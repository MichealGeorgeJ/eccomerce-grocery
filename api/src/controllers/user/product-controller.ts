import { format } from "date-fns";
import Elysia, { t } from "elysia";
import { Types } from "mongoose";
import { Product, ProductVariant } from "../../models/product";
import { ProductCategory } from "../../models/product-category";
import { Favorites } from "../../models/user/favorites-model";
import { CartModel } from "@/models/user/cart-model";


export const productController = new Elysia({
  prefix: "/products",
  detail: {
    tags: ["User - Product"],
  },
})

  .get(
    "/",
    async ({ query, request }) => {
      const url = new URL(request.url);
      const brands = url.searchParams.getAll('brands[]').filter(Boolean);
      const styles = url.searchParams.getAll('styles[]').filter(Boolean);
      const {
        category,
        subcategory,
        q,
        page = 1,
        limit = 20,
      } = query;

      console.log(brands)
      const skip = (Number(page) - 1) * Number(limit);

      try {
        let allowedCategoryNames: string[] = [];

        // ── Resolve real category names from ProductCategory collection ──
        if (category || subcategory) {
          const catQuery: any = { active: true, isDeleted: false };

          if (category) {
            catQuery["attributes.gender"] = category.toString().toUpperCase().trim();
          }

          if (subcategory) {
            const trimmed = subcategory.toString().trim();
            catQuery.name = { $regex: `^${trimmed}$`, $options: "i" };
          }

          const matchedCategories = await ProductCategory.find(catQuery)
            .select("name")
            .lean();

          allowedCategoryNames = matchedCategories.map((c: any) => c.name);

          if (category && subcategory && allowedCategoryNames.length === 0) {
            return {
              success: true,
              data: [],
              pagination: {
                page: Number(page),
                limit: Number(limit),
                total: 0,
                totalPages: 0,
                hasNext: false,
                hasPrev: false,
              },
            };
          }
        }

        // ── Build Product filter ──
        let productFilter: any = {
          isActive: true,
          isDeleted: false,
        };
        if(category) {
productFilter.category = { $in: [category] };
        }

        // Category filter
        if (allowedCategoryNames.length > 0) {
          productFilter.category = { $in: allowedCategoryNames };
        }

        // ── BRAND FILTER: EXACT MATCH + CASE-INSENSITIVE ──
        if (Array.isArray(brands) && brands.length > 0) {
          const exactBrands = brands
            .map((b: string) => b.trim())
            .filter(Boolean);

          if (exactBrands.length > 0) {
            productFilter.brandName = {
              $in: exactBrands.map(b => new RegExp(`^${b}$`, "i")), // Exact match, ignore case
            };
          }
        }

        // ── STYLE FILTER: EXACT MATCH + CASE-INSENSITIVE ──
        if (Array.isArray(styles) && styles.length > 0) {
          const exactStyles = styles
            .map((s: string) => s.trim())
            .filter(Boolean);

          if (exactStyles.length > 0) {
            productFilter.style = {
              $in: exactStyles.map(s => new RegExp(`^${s}$`, "i")),
            };
          }
        }

        // ── Search query (q) ──
        if (q?.trim()) {
          const searchTerm = q.trim();
          productFilter.$or = [
            { productName: { $regex: searchTerm, $options: "i" } },
            { productCode: { $regex: searchTerm, $options: "i" } },
          ];
        }

        // ── Execute queries with collation for case-insensitive exact matching ──
        const collation = { locale: "en", strength: 2 }; // strength 2 = case + accent insensitive
        console.log(productFilter, 'productFilter');
        const [products, total] = await Promise.all([
          Product.find(productFilter)
            .collation(collation)
            .populate({
              path: "primaryVariant",
              match: { isActive: true, stock: { $gt: 0 } },
              select: "images color size stock priceDetails sku",
            })
            .select("-__v -isDeleted")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(Number(limit))
            .lean(),

          Product.countDocuments(productFilter).collation(collation),
        ]);

        // Remove products without a valid primary variant (out of stock or inactive)
        const validProducts = products.filter((p: any) => p.primaryVariant !== null);












        const productsWithVariants = await Promise.all(
          validProducts.map(async (product) => {
            // Count total active variants
            const totalVariants = await ProductVariant.countDocuments({
              productId: product._id,
              isActive: true,
              isDeleted: false,
            });

            // Fetch paginated variants
            const variants = await ProductVariant.find({
              productId: product._id,
              isActive: true,
              isDeleted: false,
            })
              .sort({ createdAt: -1 })
              .skip(skip)
              .limit(limit)
              .lean();

            return {
              ...product,
              totalVariants,
              variants,
            };
          })
        );






        


        // Pagination info
        const totalPages = Math.ceil(total / Number(limit));

        return {
          success: true,
          data: productsWithVariants,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            totalPages,
            hasNext: Number(page) < totalPages,
            hasPrev: Number(page) > 1,
          },
        };
      } catch (error: any) {
        console.error("Product listing error:", error);
        return {
          success: false,
          message: "Failed to fetch products",
          error: error.message || "Internal server error",
        };
      }
    },
    {
      query: t.Object({
        category: t.Optional(t.String()),
        subcategory: t.Optional(t.String()),
        brands: t.Optional(t.Array(t.String())),
        styles: t.Optional(t.Array(t.String())),
        q: t.Optional(t.String()),
        page: t.Optional(t.Number({ minimum: 1, default: 1 })),
        limit: t.Optional(t.Number({ minimum: 1, maximum: 100, default: 20 })),
      }),
    }
  )
  .get(
    "/:id",
    async ({ params, query }) => {
      const { id } = params;
      const { userId } = query as { userId?: string };

      try {
        // Find active, non-deleted product with populated primaryVariant
        const product = await Product.findOne({
          _id: id,
          isActive: true,
          isDeleted: false
        })
          .populate({
            path: "primaryVariant",
            match: { isActive: true }
          })
          .lean();

        if (!product) {
          return {
            message: "Product not found or inactive",
            status: false,
          };
        }

        // Fetch all active variants
        let variants: any[] = await ProductVariant.find({
          productId: id,
          isActive: true,
          isDeleted: false
        }).lean();

        // Ensure primary variant is always at index 0
        if (product.primaryVariant) {
          const primaryIdStr = product.primaryVariant._id.toString();
          const primaryVariantIndex = variants.findIndex(
            (v) => v._id.toString() === primaryIdStr
          );

          if (primaryVariantIndex > -1) {
            // Remove primary variant from its current position
            const [primaryVariant] = variants.splice(primaryVariantIndex, 1);
            // Place it at the beginning
            variants.unshift(primaryVariant);
          }
        }

        // Attach cart status if user is logged in
        if (userId) {
          await Promise.all(
            variants.map(async (variant) => {
              const cartItem = await CartModel.findOne({
                userId,
                variantId: variant._id,
              }).lean();

              variant.isAddedToCart = !!cartItem;
              variant.quantity = cartItem?.quantity || 0;
            })
          );
        } else {
          // Default for guests
          variants.forEach((variant) => {
            variant.isAddedToCart = false;
            variant.quantity = 0;
          });
        }

        // Check if product is in user's favorites
        let isFavourite = false;
        if (userId) {
          const favoriteDoc = await Favorites.findOne({ userId }).lean();
          if (favoriteDoc?.products) {
            isFavourite = favoriteDoc.products.some(
              (p: any) => p.toString() === product._id.toString()
            );
          }
        }

        // Final response
        return {
          message: "Product fetched successfully",
          status: true,
          data: {
            product: {
              ...product,
              isFavourite,
            },
            variants, // primary variant guaranteed at index 0
          },
        };
      } catch (error: any) {
        console.error("Error fetching product:", error);
        return {
          message: "Error fetching product",
          error: error.message,
          status: false,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      query: t.Object({
        userId: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get product by ID with variants (primary variant always first)",
        description: "Returns a single product with all active variants. The primary variant is guaranteed to be at index 0 in the variants array. Includes cart status and favorite flag when userId is provided.",
        tags: ["Products"],
      },
    }
  )

  .get('/trending', async ({ query, set }) => {
    try {
      const products = await Product.find({ isActive: true, isDeleted: false })
        .populate('primaryVariant')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();


        const productsWithVariants = await Promise.all(
            products.map(async (product) => {
              // Count total active variants
              const totalVariants = await ProductVariant.countDocuments({
                productId: product._id,
                isActive: true,
                isDeleted: false,
              });

              // Fetch paginated variants
              const variants = await ProductVariant.find({
                productId: product._id,
                isActive: true,
                isDeleted: false,
              })
                .sort({ createdAt: -1 }) 
                .lean();

              return {
                ...product,
                totalVariants,
                variants,
              };
            })
          );





      return {
        message: "Trending products fetched successfully",
        data: productsWithVariants,
        status: true,
      };
    } catch (error: any) {
      set.status = 500
      return {
        error: error.message,
        status: false,
        message: "Error fetching trending products",
      };
    }
  })
  .get(
    '/styles',
    async ({ query }) => {
      const page = Math.max(1, parseInt(query.page as string) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(query.limit as string) || 50));
      const search = (query.search as string || '').trim();

      const skip = (page - 1) * limit;

      // Build match condition
      const match: any = {
        isActive: true,
        isDeleted: false,
        style: { $exists: true, $ne: null, $ne: '', $ne: 'N/A' }
      };

      if (search) {
        match.style = { $regex: search, $options: 'i' };
      }

      const aggregation = await Product.aggregate([
        { $match: match },

        {
          $group: {
            _id: '$style',
            count: { $sum: 1 }
          }
        },

        { $sort: { count: -1 } },

        {
          $project: {
            name: '$_id',
            count: 1,
            _id: 0
          }
        },

        {
          $facet: {
            data: [{ $skip: skip }, { $limit: limit }],
            totalCount: [{ $count: 'total' }]
          }
        }
      ]);

      const result = aggregation[0];
      const data = result?.data || [];
      const total = result?.totalCount[0]?.total || 0;
      const totalPages = Math.ceil(total / limit);

      return {
        message: 'Styles fetched successfully',
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        },
        status: true
      };
    }, {
    query: t.Object({
      page: t.Optional(t.Numeric({ minimum: 1 })),
      limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
      search: t.Optional(t.String())
    }),
  })

  .get('/recommended', async ({ query, set, request }) => {
    try {
      const url = new URL(request.url);
      const keywords = url.searchParams.getAll('keyword[]').filter(Boolean);
      const { page = 1, limit = 20 } = query;

      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
      const skip = (pageNum - 1) * limitNum;

      if (keywords.length === 0) {
        return {
          success: true,
          data: [],
          pagination: { page: pageNum, limit: limitNum, total: 0, pages: 0 }
        };
      }

      // Clean & escape keywords for regex safety
      const cleanKeywords = keywords
        .map(k => k.trim())
        .filter(k => k.length > 0);

      const searchRegex = cleanKeywords.map(k => new RegExp(k, 'i'));

      // Match ANY keyword in these fields
      const matchQuery = {
        isActive: true,
        isDeleted: false,
        $or: [
          { brandName: { $in: searchRegex } },
          { productName: { $in: searchRegex } },
          { pattern: { $in: searchRegex } },
          { style: { $in: searchRegex } },
          { description: { $in: searchRegex } },
        ]
      };

      const [products, total] = await Promise.all([
        Product.find(matchQuery)
          .populate({
            path: 'primaryVariant',
            select: 'color size stock images sku priceDetails isPrimary',
          })
          .sort({ ratings: -1, createdAt: -1 })
          .skip(skip)
          .limit(limitNum)
          .lean(), // faster + cleaner output

        Product.countDocuments(matchQuery)
      ]);

      set.status = 200;
      return {
        success: true,
        data: products,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum || 1)
        }
      };

    } catch (error) {
      console.error("Recommended products error:", error);
      set.status = 500;
      return { success: false, message: "Internal server error" };
    }
  }, {
    query: t.Object({
      page: t.Optional(t.Numeric()),
      limit: t.Optional(t.Numeric()),
    })
  })
.get('/offers', async ({ set, query }) => {
  const { page, limit } = query;
  try {
    const _page = page ?  +page : 1;
    const _limit = limit ? +limit : 20;
    const skip = (_page - 1) * _limit;

    const baseMatch = [
      { $match: { isActive: true, isDeleted: false } },
      {
        $lookup: {
          from: 'productvariants',
          localField: '_id',
          foreignField: 'productId',
          as: 'variants',
        },
      },
      {
        $addFields: {
          variants: {
            $filter: {
              input: '$variants',
              as: 'v',
              cond: {
                $and: [
                  { $eq: ['$$v.isActive', true] },
                  { $eq: ['$$v.isDeleted', false] },
                ],
              },
            },
          },
        },
      },
      {
        $match: {
          'variants.priceDetails.offerPercentage': { $gt: 0 },
        },
      },
    ];

    // Run total count and paginated data in parallel
    const [countResult, offerProducts] = await Promise.all([
      Product.aggregate([...baseMatch, { $count: 'total' }]),
      Product.aggregate([
        ...baseMatch,
        { $skip: skip },
        { $limit: _limit },
        {
          $lookup: {
            from: 'productvariants',
            localField: 'primaryVariant',
            foreignField: '_id',
            as: 'primaryVariant',
          },
        },
        { $unwind: { path: '$primaryVariant',  } },
        { $addFields: { totalVariants: { $size: '$variants' } } },
      ]),
    ]);

    const total = countResult[0]?.total ?? 0;
    const totalPages = Math.ceil(total / _limit);

    set.status = 200;
    return {
      message: 'Offer products fetched successfully',
      data: offerProducts,
      pagination: {
        total,
        totalPages,
        currentPage: _page,
        limit: _limit,
        hasNextPage: _page < totalPages,
        hasPrevPage: _page > 1,
      },
      status: true,
    };
  } catch (error) {
    console.log(error);
    set.status = 500;
    return { message: 'Internal server error', status: false };
  }
},{
  
  query: t.Object({
    page: t.Optional(t.Number()),
    limit: t.Optional(t.Number()),
  }),
})