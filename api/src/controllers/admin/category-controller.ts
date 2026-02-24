import Elysia, { t } from "elysia";
import { ProductCategory } from "../../models/product-category";
import { deleteFile, saveFile } from "@/lib/file-s3";
import { Image } from 'lucide-react';


function parseAttributes(attrs: any) {
  try {
    if (typeof attrs === "string") return JSON.parse(attrs);
    return attrs;
  } catch {
    return {};
  }
}
export const productCategoryController = new Elysia({
  prefix: "/categories",
  detail: {
    tags: ["Admin - Product Category"],
  },
})
  .get(
    "/",
    async ({ query }) => {
      try {
        const { page, limit, q } = query;
        const _limit = limit || 10;
        const _page = page || 1;

        const searchQuery: Partial<Record<string, unknown>> = {
          isDeleted: false,
        };

        if( query.active !== undefined ) {
          searchQuery.active = query.active;
        }

        if (q) {
          searchQuery.$or = [
            { name: { $regex: q, $options: "i" } },
            { slug: { $regex: q, $options: "i" } },
            { description: { $regex: q, $options: "i" } }
          ];
        }

        const categories = await ProductCategory.find(searchQuery)
          .skip((_page - 1) * _limit)
          .limit(_limit)
          .sort({ order: 1 })
          .exec();

        const totalCategories = await ProductCategory.countDocuments(
          searchQuery
        );

        return {
          message: "Categories Fetched Successfully",
          data: categories,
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
        active: t.Optional(t.Boolean()),
      }),
      detail: {
        summary: "Get all product categories for admin panel",
      },
    }
  )
  .get(
    "/activeStatus",
    async () => {
      try {
        const categories = await ProductCategory.find({ isDeleted: false })
          .select("active")
          .exec();

        if (!categories.length) {
          return {
            message: "No categories found",
            status: "error",
            majorityActive: false,
          };
        }
        const activeCount = categories.filter((cat) => cat.active).length;

        return {
          message: "Active status fetched successfully",
          status: "success",
          activeStatus: activeCount > 0,
        };
      } catch (error: any) {
        console.error(error);
        return {
          error: error.message,
          status: "error",
        };
      }
    },
    {
      detail: {
        summary: "Check if majority of product categories are active",
      },
    }
  )
  .post(
    "/",
    async ({ body, set }) => {
      try {
        const {
          name,
          slug,
          description,
          order,
          status,
          image,
          attributes
        } = body;

        console.log('Attributes received:', attributes);

        // Check if category with same name or slug already exists
        const existing = await ProductCategory.findOne({
          $or: [{ name }, { slug }],
          isDeleted: false,
        });

        if (existing) {
          return { 
            message: "Category with this name or slug already exists", 
            status: false 
          };
        }

        const parsedAttrs = parseAttributes(attributes);
        const categoryData: any = {
          name,
          slug,
          description,
          order: Number(order) || 0,
          active: status === "active",
          attributes: {
            gender:  "WOMEN",
            ageGroup:  "ADULT",
            season:  []
          }
        };

        if(image) {
          try {
            const { ok, filename, url } = await saveFile(image, "categories");
            if(!ok) {
              return { 
                message: "Error uploading image", 
                status: false
              };
            }
            categoryData.image = url;
            // categoryData.imageURL = url;
          } catch (error: any) {
            return { 
              message: "Error saving image", 
              status: false,
              error: error.message
            };
          }
        }
        const category = await ProductCategory.create(categoryData);

        return {
          message: "Category Created Successfully",
          data: {
            id: category._id,
            name: category.name,
            slug: category.slug
          },
          status: true,
        };
      } catch (error) {
        set.status=500;
        console.error(error);
        return {
          status: false,
          error,
        };
      }
    },
    {
      body: t.Object({
        name: t.String({
          minLength: 1,
          error: "Name is required"
        }),
        slug: t.String({
          minLength: 1,
          error: "Slug is required"
        }),
        description: t.String({
          default: ""
        }),
        
        order: t.Union([t.Number({ default: 0 }), t.String({ default: '0' })]),
        status: t.String({
          enum: ["active", "inactive"],
          default: "active"
        }),
        attributes: t.Optional(t.Any()),
        image: t.Optional(t.File()),
      }),
      detail: {
        summary: "Create a new product category",
      },
    }
  )
  .get(
    "/select",
    async () => {
      try {
        const categories = await ProductCategory.find({
          isDeleted: false,
          active: true
        })
          .select("name slug _id attributes")
          .sort({ order: 1 })
          .exec();

        return {
          categories,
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
      detail: {
        summary: "Get all product categories for admin panel dropdown",
      },
    }
  )
  .get(
    "/:id",
    async ({ params }) => {
      try {
        const category = await ProductCategory.findById(params.id);

        if (!category || category.isDeleted) {
          return { 
            message: "Category not found", 
            status: false 
          };
        }

        return {
          message: "Category fetched successfully",
          data: category,
          status: true,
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
      params: t.Object({
        id: t.String()
      }),
      detail: {
        summary: "Get a single category by ID",
      },
    }
  )
  .put(
  "/:id",
  async ({ params, body }) => {
    try {
      const category = await ProductCategory.findById(params.id);

      if (!category || category.isDeleted) {
        return { 
          message: "Category not found", 
          status: false 
        };
      }

      const {
        name,
        slug,
        description,
        order,
        status,
        image,
        attributes
      } = body;

      const parsedAttrsPut = parseAttributes(attributes);

      // Check if another category with same name or slug exists
      const existing = await ProductCategory.findOne({
        _id: { $ne: params.id },
        $or: [{ name }, { slug }],
        isDeleted: false,
      });

      if (existing) {
        return { 
          message: "Another category with this name or slug already exists", 
          status: false 
        };
      }


      // Update category fields
      category.name = name;
      category.slug = slug;
      category.description = description;
      category.order = Number(order) || category.order || 0;
      category.active = status === "active";
      if(image) {
        try {
          if(category.image) {
            const key = category.image.split('.com/')[1];
            await deleteFile(key ?? category.image)
          }
          const { ok, filename, url } = await saveFile(image, "categories");
          if(!ok) {
            return { 
              message: "Error uploading image", 
              status: false
            };
          }
          category.image = url ?? "";
          // category.imageURL = url;
        } catch (error: any) {
          return { 
            message: "Error saving image", 
            status: false,
            error: error.message
          };
        }
      }

      // Type-safe attribute updates (use parsedAttrsPut if available)
      const attrSource: any = parsedAttrsPut && typeof parsedAttrsPut === 'object' ? parsedAttrsPut : attributes;
      category.attributes = {
        gender: (attrSource?.gender as "WOMEN" | "MEN" | "KIDS" | "LUXE" | "Find Store") || 
                (category.attributes?.gender as "WOMEN" | "MEN" | "KIDS" | "LUXE" | "Find Store") || 
                "WOMEN",
        ageGroup: (attrSource?.ageGroup as "ADULT" | "TEEN" | "CHILD" | "INFANT") || 
                  (category.attributes?.ageGroup as "ADULT" | "TEEN" | "CHILD" | "INFANT") || 
                  "ADULT",
        season: attrSource?.season || category.attributes?.season || []
      };

      await category.save();

      return {
        message: "Category updated successfully",
        status: true,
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
    params: t.Object({
      id: t.String(),
    }),
    body: t.Object({
      name: t.String({
        minLength: 1,
        error: "Name is required"
      }),
      slug: t.String({
        minLength: 1,
        error: "Slug is required"
      }),
      description: t.String({
        default: ""
      }),
      order: t.Union([t.Number({ default: 0 }), t.String({ default: '0' })]),
      status: t.String({
        enum: ["active", "inactive"],
        default: "active"
      }),
      image: t.Optional(t.File()),
      attributes: t.Optional(t.Any()),
    }),
    detail: {
      summary: "Update a category",
    },
  }
)
.patch('/toggle-status/:id',
  async ({ params }) => {
    try {
      const category = await ProductCategory.findById(params.id);

      if (!category || category.isDeleted) {
        return { 
          message: "Category not found", 
          status: false 
        };
      }
      category.active = !category.active;
      await category.save();

      return {
        message: "Category status updated successfully",
        status: true,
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
    params: t.Object({
      id: t.String(),
    }),
    detail: {
      summary: "Toggle category active status",
    },
  }
)
  .delete(
    "/:id",
    async ({ params }) => {
      try {
        const category = await ProductCategory.findById(params.id);

        if (!category || category.isDeleted) {
          return { 
            message: "Category not found", 
            status: false 
          };
        }

        // Soft delete by setting isDeleted to true
        category.isDeleted = true;
        category.active = false;
        await category.save();

        return {
          message: "Category deleted successfully",
          status: true,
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
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        summary: "Delete a category (soft delete)",
      },
    }
  )
  .delete(
    "/permanent/:id",
    async ({ params }) => {
      try {
        const category = await ProductCategory.findById(params.id);

        if (!category) {
          return { 
            message: "Category not found", 
            status: false 
          };
        }

        // Permanent delete from database
        await ProductCategory.findByIdAndDelete(params.id);

        return {
          message: "Category permanently deleted",
          status: true,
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
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        summary: "Delete a category permanently",
      },
    }
  );