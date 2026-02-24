import React, { useRef, useState, useEffect, useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { _axios } from "@/lib/axios";
import type { ApiResponse, Product } from "@/types/product.types";
import ProductCard from "./ProductCard";

// Helper: calculate items per page based on screen size
const getItemsPerPage = () => {
  if (typeof window === "undefined") return 10;
  const width = window.innerWidth;
  if (width >= 1280) return 8;     // lg / xl
  if (width >= 768)  return 6;     // md
  if (width >= 640)  return 4;     // sm
  return 3;                         // mobile
};

const useDragScroll = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const handleMouseDown = (e: MouseEvent) => {
      setIsDragging(true);
      setStartX(e.pageX - element.offsetLeft);
      setScrollLeft(element.scrollLeft);
      element.style.cursor = "grabbing";
      element.style.userSelect = "none";
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      element.style.cursor = "grab";
      element.style.userSelect = "";
    };

    const handleMouseLeave = () => {
      setIsDragging(false);
      element.style.cursor = "grab";
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      e.preventDefault();
      const x = e.pageX - element.offsetLeft;
      const walk = (x - startX) * 1.8; // adjust sensitivity if needed
      element.scrollLeft = scrollLeft - walk;
    };

    const preventWheelDefault = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        element.scrollLeft += e.deltaX * 1.5;
      }
    };

    element.addEventListener("mousedown", handleMouseDown);
    element.addEventListener("mousemove", handleMouseMove);
    element.addEventListener("mouseup", handleMouseUp);
    element.addEventListener("mouseleave", handleMouseLeave);
    element.addEventListener("wheel", preventWheelDefault, { passive: false });

    return () => {
      element.removeEventListener("mousedown", handleMouseDown);
      element.removeEventListener("mousemove", handleMouseMove);
      element.removeEventListener("mouseup", handleMouseUp);
      element.removeEventListener("mouseleave", handleMouseLeave);
      element.removeEventListener("wheel", preventWheelDefault);
    };
  }, [isDragging, startX, scrollLeft]); // deps for correctness

  return { scrollRef, isDragging };
};

const HomePageOfferProducts: React.FC = () => {
  const { scrollRef, isDragging } = useDragScroll();
  const [limit] = useState(getItemsPerPage()); // can also use useState + resize listener

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useInfiniteQuery<ApiResponse>({
    queryKey: ["offer-products", limit],
    queryFn: async ({ pageParam = 1 }) => {
      const res = await _axios.get("/user/products/offers", {
        params: {
          page: pageParam,
          limit,
        },
      });
      return res.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasNextPage ? lastPage.pagination.currentPage + 1 : undefined,
    initialPageParam: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Flatten all pages into one array
  const allProducts = useMemo(
    () => data?.pages.flatMap((page) => page.data ?? []) ?? [],
    [data]
  );

  // Intersection observer to trigger next page near the end
  useEffect(() => {
    if (!scrollRef.current || !hasNextPage || isFetchingNextPage) return;

    const container = scrollRef.current;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextPage();
        }
      },
      { root: container, rootMargin: "0px 400px 0px 0px", threshold: 0.1 } // trigger ~400px before end
    );

    // Observe the last product card (or a sentinel div)
    const lastChild = container.lastElementChild;
    if (lastChild) observer.observe(lastChild);

    return () => {
      if (lastChild) observer.unobserve(lastChild);
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, allProducts.length]);

  // Handle resize → update limit (optional – better UX but more complex)
  // You can add a useEffect + resize listener to update limit and refetch if needed

  if (isLoading) {
    return (
      <section className="py-12 px-4 bg-gray-50">
        <div className="w-[90%] mx-auto">
          <div className="flex overflow-x-auto scrollbar-hidden gap-6">
            {[...Array(limit)].map((_, i) => (
              <div
                key={i}
                className="bg-gray-200 rounded-xl aspect-[3/4] animate-pulse min-w-[178px] md:min-w-[250px]"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (isError || allProducts.length === 0) {
    return (
      <section className="py-20 text-center text-gray-600 w-[90%] mx-auto">
        No offer products found
      </section>
    );
  }

  return (
    <section className="w-[90%] mx-auto mt-3 lg:mt-20">
      <p className="mt-6 sm:mt-0 text-center text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-bold mb-6 sm:mb-10 md:mb-16 lg:mb-20">
        OFFER PRODUCTS
      </p>

      <div className="mx-auto relative">
        <div
          ref={scrollRef}
          className="flex overflow-x-auto scrollbar-hidden gap-6 py-2 cursor-grab active:cursor-grabbing select-none"
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {allProducts.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              isDragging={isDragging}
              className="min-w-[178px] md:min-w-[220px] flex-shrink-0 snap-start max-w-[100px] md:max-w-[220px]"
            />
          ))}

          {/* Loading indicator at the end */}
          {/* {isFetchingNextPage && hasNextPage && (
            <div className="flex-shrink-0 min-w-[250px] flex items-center justify-center">
              <div className="w-10 h-10 border-4 border-t-blue-500 border-gray-200 rounded-full animate-spin" />
            </div>
          )} */}
        </div>
      </div>
    </section>
  );
};

export default HomePageOfferProducts;