import { Config } from "@/models/config-model";
import { Product } from "@/models/product";
import Elysia, { t } from "elysia";
import { ProductCategory } from "../../models/product-category";

export const categoriesController = new Elysia({
  prefix: "/categories",
  detail: {
    tags: ["User - Categories"],
  },
})
  // .get(
  //   "/all",
  //   async ({ query }) => {
  //     try {
  //       const { limit, page } = query;

  //       let _limit = limit || 50;
  //       let _page = page || 1;

  //       const categories = await ProductCategory.find(
  //         {
  //           active: true,
  //         },
  //         "name image colorCode searchImage iosColorCode"
  //       )
  //         .sort({ order: 1 })
  //         .skip((_page - 1) * _limit)
  //         .limit(_limit)
  //         .exec();

  //       const categoryPromises = categories.map(async (category) => {
  //         const totalProducts = await Product.countDocuments({
  //           category: category._id,
  //           active: true,
  //         });

  //         return {
  //           ...category.toObject(),
  //           totalProducts,
  //         };
  //       });

  //       let updatedCategories = await Promise.all(categoryPromises);

  //       updatedCategories = updatedCategories.sort((a, b) => {
  //         return a.order - b.order;
  //       });

  //       return {
  //         categories: updatedCategories,
  //         status: "success",
  //       };
  //     } catch (error) {
  //       console.log(error);
  //       return {
  //         error,
  //         status: "error",
  //       };
  //     }
  //   },
  //   {
  //     query: t.Object({
  //       page: t.Optional(t.Number({ default: 1 })),
  //       limit: t.Optional(t.Number({ default: 50 })),
  //     }),
  //     detail: {
  //       summary: "Get all categories for app side",
  //     },
  //   }
  // )
  .get(
    "/",
    async ({ query }) => {
      try {
        const { page, limit, q, category } = query;
        const _limit = limit || 10;
        const _page = page || 1;
        console.log(category,"category")
        const searchQuery: Partial<Record<string, unknown>> = {
          isDeleted: false,
          "attributes.gender": category,
        };

        if (q) {
          searchQuery.$or = [
            { name: { $regex: q, $options: "i" } },
            { slug: { $regex: q, $options: "i" } }
          ];
        }

        const categories = await ProductCategory.find(searchQuery)
        .select("name")
          .skip((_page - 1) * _limit)
          .limit(_limit)
          .sort({ order: 1 })
          .exec();

        const totalCategories = await ProductCategory.countDocuments(
          searchQuery
        );

        return {
          message: "Categories Fetched Successfully",
          categories: categories,
          status: "success",
          total: totalCategories,
        };
      } catch (error) {
        console.error(error);
        return {
          error,
          status: "error",
        };
      }
    },
    {
      query: t.Object({
        page: t.Number({
          default: 1,
        }),
        limit: t.Number({
          default: 10,
        }),
        q: t.String({
          default: "",
        }),
        category: t.String({
          default: "",
        })
      }),
      detail: {
        summary: "Get all product categories for admin panel",
      },
    }
  )


  .get(
    "/count",
    async ({ query }) => {
      try {
        const { limit, page } = query;

        let _limit = limit || 10;
        let _page = page || 1;

        const categories = await ProductCategory.find({
          active: true,
        })
          .skip((_page - 1) * _limit)
          .limit(_limit)
          .sort({ name: 1 })
          .exec();

        const updatedCategories = await Promise.all(
          categories.map(async (category) => {
            const [productCount,vegProducts, nonVegProducts,] = await Promise.all([
              Product.countDocuments({
                category: category._id,
                active: true,
              }),
              Product.countDocuments({
                category: category._id,
                active: true,
                type: "Veg",
              }),
              Product.countDocuments({
                category: category._id,
                active: true,
                type: "Non-Veg",
              }),
            ]) 

            return {
              ...category.toObject(),
              productCount,
              nonVegProducts,
              vegProducts,
            };
          })
        );

        return {
          categories: updatedCategories,
          status: "success",
        };
      } catch (error) {
        console.log(error);
        return {
          error,
          status: "error",
        };
      }
    },
    {
      query: t.Object({
        page: t.Optional(t.Number({ default: 1 })),
        limit: t.Optional(t.Number({ default: 10 })),
      }),
      detail: {
        summary: "Get all categories for app side",
      },
    }
  )
.get('/all', async (ctx) => {
  const { query } = ctx;
  const { page, limit } = query;

  const _limit = limit || 20;
  const _page = page || 1;
  
  try {
    // Run count and find queries in parallel for better performance
    const [totalCount, categories] = await Promise.all([
      ProductCategory.countDocuments({ isDeleted: false }),
      ProductCategory.find({ isDeleted: false })
        .select("name slug image")
        .skip((_page - 1) * _limit)
        .limit(_limit)
        .sort({ order: 1 })
        .lean()
    ]);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / _limit);
    const hasNextPage = _page < totalPages;
    const hasPreviousPage = _page > 1;

    return {
      categories,
      pagination: {
        currentPage: _page,
        limit: _limit,
        totalCount,
        totalPages,
        hasNextPage,
        hasPreviousPage,
      },
      status: "success",
    };
  } catch (error) {
    console.log(error);
    ctx.set.status = 500;
    return {
      status: "error",
      message: "Failed to fetch categories",
    };
  }
}, {
  query: t.Object({
    page: t.Optional(t.Numeric({ default: 1, minimum: 1 })),
    limit: t.Optional(t.Numeric({ default: 20, minimum: 1, maximum: 100 })),
  }),
  detail: {
    summary: "Get all categories with pagination",
  },
})

