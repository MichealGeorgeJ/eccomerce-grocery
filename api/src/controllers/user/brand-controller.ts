import Elysia, { t } from "elysia";
import { deleteFile, saveFile } from "../../lib/file-s3";
import { Brand } from "../../models/brands-model";
import { Product } from "../../models/product";

export const brandController = new Elysia({
  prefix: "/brands",
  detail: {
    tags: ["Admin - Brand"],
  },
})
// GET /user/brands
.get(
  "/",
  async ({ query }) => {
    try {
      const {
        page = 1,
        limit = 50,
        q = "",
        active = "true",
      } = query;

      const _page = Math.max(1, Number(page));
      const _limit = Math.min(100, Math.max(1, Number(limit)));
      const skip = (_page - 1) * _limit;

      const searchQuery: any = {
        isDeleted: false,
        active: active === "true",
      };

      if (q?.trim()) {
        const term = q.trim();
        searchQuery.$or = [
          { name: { $regex: term, $options: "i" } },
          { description: { $regex: term, $options: "i" } },
        ];
      }

      const [brands, total] = await Promise.all([
        Brand.find(searchQuery)
          .skip(skip)
          .limit(_limit)
          .sort({ name: 1 })
          .lean(),

        Brand.countDocuments(searchQuery),
      ]);

      const brandsWithCounts = await Promise.all(
        brands.map(async (brand: any) => {
          const productCount = await Product.countDocuments({
            brandName: brand.name,
            isActive: true,
            isDeleted: false,
          });
          return {
            ...brand,
            productCount,
          };
        })
      );

      return {
        success: true,
        message: "Brands fetched successfully",
        data: brandsWithCounts,
        pagination: {
          page: _page,
          limit: _limit,
          total,
          totalPages: Math.ceil(total / _limit),
          hasNext: _page < Math.ceil(total / _limit),
          hasPrev: _page > 1,
        },
      };
    } catch (error: any) {
      console.error("Error fetching brands:", error);
      return {
        success: false,
        error: error.message,
        data: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
      };
    }
  },
  {
    query: t.Object({
      page: t.Optional(t.Number({ minimum: 1, default: 1 })),
      limit: t.Optional(t.Number({ minimum: 1, maximum: 100, default: 50 })),
      q: t.Optional(t.String()),
      active: t.Optional(t.Union([t.Literal("true"), t.Literal("false")])),
    }),
  }
)
  .get(
    "/activeStatus",
    async () => {
      try {
        const brands = await Brand.find({ isDeleted: false })
          .select("active")
          .exec();

        if (!brands.length) {
          return {
            message: "No brands found",
            status: "error",
            majorityActive: false,
          };
        }
        const activeCount = brands.filter((brand:any) => brand.active).length;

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
        summary: "Check if majority of brands are active",
      },
    }
  )
  .post(
    "/",
    async ({ body, set }) => {
      try {
    console.log('Creating brand with data:');

        const {
          name,
          description,
          logo,
          active,
        } = body;

        // Check if brand with same name already exists
        const existing = await Brand.findOne({
          name,
          isDeleted: false,
        });

        if (existing) {
          return { 
            message: "Brand with this name already exists", 
            status: false 
          };
        }

        const brandData: any = {
          name,
          description,
          active: active === "true",
        };

        // Handle logo upload
        if (logo) {
          const { ok, filename, url } = await saveFile(logo, "brand");

          if (!ok) {
            set.status = 400;
            return { message: "Error uploading logo", status: false };
          }

          brandData.logo = url || filename;
        }

        const brand = await Brand.create(brandData);

        return {
          message: "Brand Created Successfully",
          data: {
            id: brand._id,
            name: brand.name,
          },
          status: true,
        };
      } catch (error) {
        console.error(error);
        return {
          status: false,
          error,
        };
      }
    },
    {
body: t.Object({
  name: t.String({ minLength: 1, message: "Name is required" }),
  description: t.String({ default: "" }),
  logo: t.Optional(
 t.File({
        // maxSize: "200k",
        error: "Logo must be less than 200KB",
      }),
  ),
  active: t.String()
}),
      detail: {
        summary: "Create a new brand",
      },
    }
  )
  .get(
  "/select",
  async () => {
    try {
      const brands = await Brand.find({ active: true })
        .select("name _id")
        .sort({ name: 1 })
        .exec();


      return {
        brands,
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
    detail: { summary: "Get all brands for admin panel dropdown" },
  }
)

  .get(
    "/:id",
    async ({ params }) => {
      try {
        const brand = await Brand.findById(params.id);

        if (!brand || brand.$isDeleted()) {
          return { 
            message: "Brand not found", 
            status: false 
          };
        }

        return {
          message: "Brand fetched successfully",
          data: brand,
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
        summary: "Get a single brand by ID",
      },
    }
  )
.put(
  "/:id",
  async ({ params, body }) => {
    try {
      const brand = await Brand.findById(params.id);
      if (!brand || brand.$isDeleted()) {
        return { message: "Brand not found", status: false };
      }

      const { name, description, logo, active } = body;

      // ---- duplicate name check ------------------------------------------------
      const existing = await Brand.findOne({
        _id: { $ne: params.id },
        name,
        isDeleted: false,
      });
      if (existing) {
        return { message: "Another brand with this name already exists", status: false };
      }

      // ---- logo handling (optional) -------------------------------------------
      if (logo instanceof File) {
        // new file uploaded → replace old one
        const { ok, filename, url } = await saveFile(logo, "brand");
        if (!ok) return { message: "Failed to upload logo", status: false };

        if (brand.logo) await deleteFile(brand.logo);
        brand.logo = url || filename;
      }
      // else → logo omitted → keep the existing one (no change)

      // ---- update fields -------------------------------------------------------
      brand.name = name;
      brand.description = description ?? "";
      brand.active = active === "true" ;

      await brand.save();

      return { message: "Brand updated successfully", status: true };
    } catch (error: any) {
      console.error(error);
      return { error: error.message ?? "Server error", status: "error" };
    }
  },
  {
    params: t.Object({ id: t.String() }),
body: t.Object({
  name: t.String({ minLength: 1, message: "Name is required" }),
  description: t.String({ default: "" }),
  logo: t.Optional(
 t.File({
        // maxSize: "200k",
        error: "Logo must be less than 200KB",
      }),
  ),
  active: t.String()
}),
    detail: { summary: "Update a brand" },
  }
)
.patch('/toggle-status/:id', async ({ params }) => {
  try {
    const brand = await Brand.findById(params.id);

    if (!brand || brand.$isDeleted()) {
      return { message: "Brand not found", status: false };
    }

    brand.active = !brand.active;
    await brand.save();

    return {
      message: `Brand ${brand.active ? 'activated' : 'deactivated'} successfully`,
      status: true,
    };
  } catch (error) {
    console.error(error);
    return { error, status: "error" };
  }
}, {
  params: t.Object({
    id: t.String(),
  }),
  detail: {
    summary: "Toggle brand active status",
  },
})
  .delete("/:id", async ({ params }) => {
  try {
    const brand = await Brand.findById(params.id);

    if (!brand) {
      return { message: "Brand not found", status: false };
    }

    if (brand.isDeleted) {
      return { message: "Brand already deleted", status: false };
    }

    const result = await Brand.updateOne(
      { _id: params.id },
      {
        $set: {
          isDeleted: true,
          active: false,
        },
      }
    );

    // Delete logo file if exists
    if (brand.logo) {
      const key = brand.logo.split('amazonaws.com/')[1] ?? brand.logo;
      const { ok } = await deleteFile(key);
      // if (!ok) {
      //   return { message: "Failed to delete logo file", status: false };
      // }
      
    }

    if (result.modifiedCount === 1) {
      return { message: "Brand deleted successfully", status: true };
    } else {
      return { message: "Failed to delete brand", status: false };
    }
  } catch (error) {
    console.error(error);
    return { error, status: "error" };
  }
})

  .delete(
    "/permanent/:id",
    async ({ params }) => {
      try {
        const brand = await Brand.findById(params.id);

        if (!brand) {
          return { 
            message: "Brand not found", 
            status: false 
          };
        }

        // Delete logo file if exists
        if (brand.logo) {
          deleteFile(brand.logo);
        }

        // Permanent delete from database
        await Brand.findByIdAndDelete(params.id);

        return {
          message: "Brand permanently deleted",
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
        summary: "Delete a brand permanently",
      },
    }
  )
  .delete('/logo/:id', async ({ params, query, set }) => {
    const { key } = query;
    try {
      const brand = await Brand.findById(params.id);
      if (!brand) {
        set.status = 404;
        return { message: "Brand not found", status: false };
      }

      if (key) {
        const { ok } = await deleteFile(key);
        if (ok) {
          brand.logo = "";
          await brand.save();
        }
              return { message: "Brand image deleted successfully", status: true };

      }
      set.status = 400;
      return { message: "No key provided", status: false };
    } catch (error) {
      set.status = 500;
      console.error(error);
      return { error, status: "error" };
    }
  }, {
    params: t.Object({
      id: t.String(),
    }),
    query: t.Object({
      key: t.String(),
    }),
    detail: {
      summary: "Delete a brand image",
    },
  });