import { _axios } from '@/lib/axios';
import { useInfiniteQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router';
import React, { useRef, useState, useEffect } from 'react'

// Type definitions
interface Category {
    id: string;
    name: string;
    slug: string;
    image: string;
}

interface PaginationMeta {
    currentPage: number;
    limit: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

interface CategoriesResponse {
    categories: Category[];
    pagination: PaginationMeta;
    status: string;
}

export default function ProductCategories() {
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [currentPage, setCurrentPage] = useState(0);
    const [itemsPerPage, setItemsPerPage] = useState(0);
    const navigate = useNavigate();

    const {
        data,
        isLoading,
        isError,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        error,
    } = useInfiniteQuery<CategoriesResponse>({
        queryKey: ["all-categories", itemsPerPage],
        queryFn: async ({ pageParam = 1 }) => {
            const res = await _axios.get<CategoriesResponse>(
                `user/categories/all?page=${pageParam}&limit=${itemsPerPage}`
            );
            return res.data;
        },
        getNextPageParam: (lastPage) => {
            // Use backend's hasNextPage to determine if there are more pages
            if (lastPage.pagination.hasNextPage) {
                return lastPage.pagination.currentPage + 1;
            }
            return undefined;
        },
        initialPageParam: 1,
        enabled: itemsPerPage > 0,
    });

    // Calculate items per page based on screen size (columns × 2 rows)
    useEffect(() => {
        const updateItemsPerPage = () => {
            if (window.innerWidth < 768) {
                setItemsPerPage(6); // 3 columns × 2 rows on mobile
            } else if (window.innerWidth < 1024) {
                setItemsPerPage(8); // 4 columns × 2 rows on tablet
            } else if (window.innerWidth < 1280) {
                setItemsPerPage(12); // 6 columns × 2 rows on laptop
            } else {
                setItemsPerPage(16); // 8 columns × 2 rows on desktop
            }
        };

        updateItemsPerPage();
        window.addEventListener('resize', updateItemsPerPage);
        return () => window.removeEventListener('resize', updateItemsPerPage);
    }, []);

    // Flatten all pages into single array
    const allCategories = data?.pages.flatMap(page => page.categories) ?? [];
    const totalPages = Math.ceil(allCategories.length / itemsPerPage);
    
    // Get pagination metadata from the last page
    const paginationMeta = data?.pages[data.pages.length - 1]?.pagination;

    // Prefetch next page on initial load to enable scrolling
    useEffect(() => {
        if (data && hasNextPage && !isFetchingNextPage && data.pages.length === 1) {
            // Automatically fetch the second page so user can scroll
            fetchNextPage();
        }
    }, [data, hasNextPage, isFetchingNextPage, fetchNextPage]);

    const handleScroll = () => {
        if (scrollContainerRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
            
            // Calculate current page based on scroll position
            const pageWidth = clientWidth;
            const newPage = Math.round(scrollLeft / pageWidth);
            
            if (newPage !== currentPage && newPage < totalPages) {
                setCurrentPage(newPage);
            }

            // Fetch next page when approaching the second-to-last page (proactive fetching)
            // This ensures smooth scrolling without waiting for API
            const isNearEnd = scrollLeft + clientWidth >= scrollWidth - (clientWidth * 0.5);
            
            if (isNearEnd && hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
            }
        }
    };

    const scrollToPage = (pageIndex: number) => {
        if (scrollContainerRef.current) {
            const { clientWidth } = scrollContainerRef.current;
            scrollContainerRef.current.scrollTo({
                left: clientWidth * pageIndex,
                behavior: 'smooth'
            });
        }
    };

    // Navigate to next/previous page
    const goToNextPage = () => {
        if (currentPage < totalPages - 1) {
            scrollToPage(currentPage + 1);
        } else if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage().then(() => {
                setTimeout(() => scrollToPage(currentPage + 1), 100);
            });
        }
    };

    const goToPreviousPage = () => {
        if (currentPage > 0) {
            scrollToPage(currentPage - 1);
        }
    };

    const handleCategoryClick = (category: Category) => {
    const encodedCategory = encodeURIComponent(category.name);
    navigate({
        to: `/products?category=${encodedCategory}`,
    });
    };  

    if (isLoading) return (
        <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
    );
    
    if (isError) return (
        <div className="text-center py-20">
            <div className="text-red-600 mb-2">Error loading categories</div>
            <div className="text-sm text-gray-500">{error?.message}</div>
        </div>
    );

    if (allCategories.length === 0) return (
        <div className="text-center py-20 text-gray-500">
            No categories found
        </div>
    );

    return (
        <div className="relative w-[91.5%] mx-auto mt-10">
            <div className="relative">
               
                <div
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    className="overflow-x-auto scrollbar-hidden snap-x snap-mandatory pb-4"
                >
                    <div className="flex">
                        {/* Render each page */}
                        {Array.from({ length: totalPages }).map((_, pageIndex) => {
                            const startIndex = pageIndex * itemsPerPage;
                            const pageCategories = allCategories.slice(startIndex, startIndex + itemsPerPage);
                            
                            return (
                                <div
                                    key={pageIndex}
                                    className="snap-start flex-shrink-0 px-1"
                                    style={{ width: scrollContainerRef.current?.clientWidth || '100%' }}
                                >
                                    {/* Grid with 2 rows, filling row-wise */}
                                    <div 
                                        className="grid gap-4 grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8"
                                        style={{
                                            gridTemplateRows: 'repeat(2, minmax(0, 1fr))',
                                            gridAutoFlow: 'row' // KEY CHANGE: Fill row-wise instead of column-wise
                                        }}
                                    >
                                        {pageCategories.map((category: Category, index: number) => (
                                            <div
                                                onClick={() => handleCategoryClick(category)}
                                                key={`${category.id}-${index}`}
                                                className="flex flex-col items-center gap-2 bg-[#F8F8F8] p-4 rounded-sm hover:shadow-md transition-shadow cursor-pointer"
                                            >
                                                <img
                                                    src={category.image}
                                                    alt={category.name}
                                                    className="w-20 h-20 md:w-24 md:h-24 lg:w-28 lg:h-28 xl:w-32 xl:h-32 object-contain rounded-sm"
                                                    loading="lazy"
                                                />
                                                <span className="text-sm text-center line-clamp-2 font-medium">
                                                    {category.name}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                        
                        {/* Loading indicator while fetching more */}
                        {isFetchingNextPage && (
                            <div 
                                className="snap-start flex-shrink-0 flex items-center justify-center"
                                style={{ width: scrollContainerRef.current?.clientWidth || '100%' }}
                            >
                                <div className="flex flex-col items-center gap-2">
                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                                    <span className="text-sm text-gray-500">Loading more...</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>


            </div>


            {totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-6">
                    {Array.from({ length: totalPages }).map((_, index) => (
                        <button
                            key={index}
                            onClick={() => scrollToPage(index)}
                            className={`h-2 rounded-full transition-all ${
                                currentPage === index
                                    ? 'bg-blue-600 w-6'
                                    : 'bg-gray-300 hover:bg-gray-400 w-2'
                            }`}
                            aria-label={`Go to page ${index + 1}`}
                        />
                    ))}
                    
                    {/* Show indicator for more pages available */}
                    {hasNextPage && (
                        <span className="text-xs text-gray-500 ml-2">
                            +{paginationMeta && paginationMeta.totalPages - totalPages} more
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}