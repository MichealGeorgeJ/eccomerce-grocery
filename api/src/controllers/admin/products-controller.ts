
import dayjs from "dayjs";
import Elysia, { t } from "elysia";
import { deleteFile, saveFile } from "../../lib/file-s3";
import { Product, ProductVariant } from "../../models/product";
import { Types } from "mongoose";

const bucketRegion = process.env.REGION as string
const bucketName = process.env.BUCKET_NAME;

export const productsController = new Elysia({
  prefix: "/products",
  detail: {
    tags: ["Admin - Products"],
  },
})
  .get(
    "/",
    async ({ query }) => {
      let {
        page,
        limit,
        keyword,
        category,
        brandName,
        pattern, 
        size,
        minPrice,
        maxPrice,
        minRating,
        cancelOption,
        returnAndRefund,
        isActive,
        sortBy = "createdAt",
        sortOrder = "desc",
      } = query;

      let _limit = limit ?? 10;
      let _page = page ?? 1;
 

      console.log(query, 'query params');

      try {
        // ──────────────────────────────────────────────────────
        // 1. Base filter – never return soft-deleted docs
        // ──────────────────────────────────────────────────────
        const filter: any = { isDeleted: false };

        // ──────────────────────────────────────────────────────
        // 2. Keyword – search many fields (partial, case-ins.)
        // ──────────────────────────────────────────────────────
        if (keyword) {
          const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); // safe regex
          filter.$or = [
            { productName: { $regex: escaped, $options: "i" } },
            { productCode: { $regex: escaped, $options: "i" } },
            { description: { $regex: escaped, $options: "i" } },
            { brandName: { $regex: escaped, $options: "i" } },
            { pattern: { $regex: escaped, $options: "i" } },
            { category: { $regex: escaped, $options: "i" } },
            // { gst: { $regex: escaped, $options: "i" } },
          ];
        }

        // ──────────────────────────────────────────────────────
        // 3. Simple string filters – **partial** matches
        // ──────────────────────────────────────────────────────
        const partial = (val?: string) =>
          val ? { $regex: val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } : undefined;

        if (category) filter.category = partial(category);
        if (brandName) filter.brandName = partial(brandName);
        if (pattern) filter.pattern = partial(pattern); 
        if (size) filter["variants.size"] = partial(size);

        // ──────────────────────────────────────────────────────
        // 4. Numeric / boolean filters
        // ──────────────────────────────────────────────────────
        if (minRating !== undefined) {
          const selected = Number(minRating)   // 1, 2, 3, 4 or 5

          let min: number
          let max: number = selected

          if (selected === 1) {
            min = 0
          } else {
            min = selected - 1 + 0.0001   // e.g. 2 → 1.0001, 3 → 2.0001, etc.
          }

          filter.ratings = { $gte: min, $lte: max }
        }

        if (cancelOption !== undefined) {
          filter.cancelOption = cancelOption === "true" || cancelOption === true;
        }
        if (returnAndRefund !== undefined) {
          filter.returnAndRefund = returnAndRefund === "true" || returnAndRefund === true;
        }
        if (isActive !== undefined) {
          filter.isActive = isActive === "true" || isActive === true;
        }

        // ──────────────────────────────────────────────────────
        // 5. Price range – works on the **variant** sub-document
        // ──────────────────────────────────────────────────────
        let variantFilteredProductIds: string[] | null = null;

        if (minPrice !== undefined || maxPrice !== undefined) {
          const priceFilter: any = { "priceDetails.price": {} };
          if (minPrice !== undefined) priceFilter["priceDetails.price"].$gte = Number(minPrice);
          if (maxPrice !== undefined) priceFilter["priceDetails.price"].$lte = Number(maxPrice);

          const matching = await ProductVariant.find(priceFilter)
            .distinct("productId")
            .lean();


          console.log(matching, 'matching variant product ids');

          variantFilteredProductIds = matching.map((id) => id.toString());

          if (variantFilteredProductIds.length === 0) {
            return {
              message: "No products found matching the criteria",
              status: true,
              data: [],
              page: _page,
              totalPages: 0,
              totalProducts: 0,
              limit: _limit,
            };
          }

          filter._id = { $in: variantFilteredProductIds };
        }

        // ──────────────────────────────────────────────────────
        // 6. Sorting
        // ──────────────────────────────────────────────────────
        const validSortFields = ["createdAt", "productName", "ratings", "gst"];
        const sortField = validSortFields.includes(sortBy) ? sortBy : "createdAt";
        const sort: any = { [sortField]: sortOrder === "asc" ? 1 : -1 };

        // ──────────────────────────────────────────────────────
        // 7. Parallel count + paginated fetch
        // ──────────────────────────────────────────────────────
        const [totalProducts, products] = await Promise.all([
          Product.countDocuments(filter),
          Product.find(filter)
            .skip((_page - 1) * _limit)
            .limit(_limit)
            .sort(sort)
            .lean(),
        ]);

        return {
          message: "Products Fetched Successfully",
          status: true,
          data: products,
          page: _page,
          totalPages: totalProducts > 0 ? Math.ceil(totalProducts / _limit) : 1,
          totalProducts,
          limit: _limit,
        };
      } catch (error: any) {
        console.error(error);
        return {
          error: error.message,
          status: false,
          message: "Something went wrong while fetching products",
        };
      }
    },
    {
      query: t.Object({
        page: t.Optional(t.Number({ default: 1 })),
        limit: t.Optional(t.Number({ default: 10 })),
        keyword: t.Optional(t.String()),
        category: t.Optional(t.String()),
        brandName: t.Optional(t.String()),
        pattern: t.Optional(t.String()), 
        size: t.Optional(t.String()),
        minPrice: t.Optional(t.Number()),
        maxPrice: t.Optional(t.Number()),
        minRating: t.Optional(t.Number()),
        cancelOption: t.Optional(t.Union([t.Boolean(), t.String()])),
        returnAndRefund: t.Optional(t.Union([t.Boolean(), t.String()])),
        isActive: t.Optional(t.Union([t.Boolean(), t.String()])),
        sortBy: t.Optional(t.String({ default: "createdAt" })),
        sortOrder: t.Optional(
          t.Union([t.Literal("asc"), t.Literal("desc")], { default: "desc" })
        ),
      }),
      detail: { summary: "Get all products for admin panel with filters" },
    }
  )

  .post(
    "/",
    async ({ body, set }) => {
      const {
        productDetails,
        primaryVariant,
        sizeChartImage,
        primaryVariantImages
      } = body;

      console.log(body, 'body');

      try {
        // Basic validation
        if (!productDetails || !primaryVariant || !primaryVariantImages) {
          return {
            message: "Please provide all required fields",
            status: false,
          };
        }

        // Parse JSON strings
        let product;
        let primaryVariantData;

        try {
          product = JSON.parse(productDetails);
          // product = JSON.parse(product);
          primaryVariantData = JSON.parse(primaryVariant);
          // primaryVariantData = JSON.parse(primaryVariantData);
          console.log(product, primaryVariantData, sizeChartImage, primaryVariantImages)
        } catch (parseError) {
          return {
            status: false,
            message: "Invalid JSON format for productDetails or primaryVariant",
          };
        }
        console.log(product, primaryVariantData, sizeChartImage, primaryVariantImages)
        // Validate product required fields
        const productRequiredFields = [
          'brandName',
          'productName',
          'description',
          'category',
          'productCode',
          'gst',
          'ratings',
          'pattern',
          // 'style'
        ];

        const missingProductFields = productRequiredFields.filter(field => !product[field]);

        if (missingProductFields.length > 0) {
          return {
            status: false,
            message: `Missing required product fields: ${missingProductFields.join(', ')}`,
          };
        }

        // Validate primary variant required fields
        const variantRequiredFields = [ 
          'size',
          'stock',
          'sku'
        ];

        const missingVariantFields = variantRequiredFields.filter(field => !primaryVariantData[field]);

        if (missingVariantFields.length > 0) {
          return {
            status: false,
            message: `Missing required variant fields: ${missingVariantFields.join(', ')}`,
          };
        }

        // Validate priceDetails
        if (!primaryVariantData.priceDetails) {
          return {
            status: false,
            message: "Missing priceDetails in primaryVariant",
          };
        }

        const priceRequiredFields = [
          'actualPrice',
          'strikeAmount',
          'price'
        ];

        const missingPriceFields = priceRequiredFields.filter(
          field => primaryVariantData.priceDetails[field] === undefined ||
            primaryVariantData.priceDetails[field] === null
        );

        if (missingPriceFields.length > 0) {
          return {
            status: false,
            message: `Missing required price fields: ${missingPriceFields.join(', ')}`,
          };
        }

        // Validate numeric fields
        if (isNaN(+product.gst) || +product.gst < 0 || +product.gst > 100) {
          return {
            status: false,
            message: "GST must be a number between 0 and 100",
          };
        }

        if (product.ratings !== undefined && (isNaN(+product.ratings) || +product.ratings < 0 || +product.ratings > 5)) {
          return {
            status: false,
            message: "Ratings must be a number between 0 and 5",
          };
        }

        if (isNaN(+primaryVariantData.stock) || +primaryVariantData.stock < 0) {
          return {
            status: false,
            message: "Stock must be a non-negative number",
          };
        }

        if (isNaN(+primaryVariantData.priceDetails.actualPrice) || +primaryVariantData.priceDetails.actualPrice < 0) {
          return {
            status: false,
            message: "Actual price must be a non-negative number",
          };
        }

        if (isNaN(+primaryVariantData.priceDetails.price) || +primaryVariantData.priceDetails.price < 0) {
          return {
            status: false,
            message: "Price must be a non-negative number",
          };
        }

        if (isNaN(+primaryVariantData.priceDetails.strikeAmount) || +primaryVariantData.priceDetails.strikeAmount < 0) {
          return {
            status: false,
            message: "Strike amount must be a non-negative number",
          };
        }

        const offerPercentage = primaryVariantData.priceDetails.offerPercentage || 0;
        if (isNaN(+offerPercentage) || +offerPercentage < 0 || +offerPercentage > 100) {
          return {
            status: false,
            message: "Offer percentage must be a number between 0 and 100",
          };
        }

        // Validate images
        if (!Array.isArray(primaryVariantImages) || primaryVariantImages.length === 0) {
          return {
            status: false,
            message: "At least one primary variant image is required",
          };
        }

        // Create new product
        const newProduct = new Product({
          brandName: product.brandName,
          productName: product.productName,
          description: product.description,
          category: product.category,
          productCode: product.productCode,
          pattern: product.pattern,
          style: product.style,
          gst: +product.gst,
          cancelOption: product.cancelOption !== undefined ? product.cancelOption : true,
          returnAndRefund: product.returnAndRefund !== undefined ? product.returnAndRefund : true,
          ratings: product.ratings !== undefined ? +product.ratings : 0,
          isActive: true,
        });



        // Upload size chart image
        if (sizeChartImage) {
          const { ok: sizeChartOk, filename: sizeChartFilename, url: sizeChartUrl } = await saveFile(
            sizeChartImage,
            "products",
            newProduct._id.toString()
          );

          if (sizeChartOk) {
            newProduct.sizeChartImage = sizeChartUrl || sizeChartFilename;
          }
        }

        // Upload primary variant images
        let images: string[] = [];
        if (primaryVariantImages && primaryVariantImages.length > 0) {
          const uploadVariantImages = primaryVariantImages.map(async (image: any) => {
            const { ok, filename, url } = await saveFile(image, "products", newProduct._id.toString());
            if (ok) {
              const imageUrl = url || filename;
              images.push(imageUrl);
              return { url: imageUrl };
            }
            return null;
          });

          await Promise.all(uploadVariantImages);

          // Create primary variant
          if (images.length > 0) {
            const primaryVariantDoc = new ProductVariant({
              productId: newProduct._id,
              color: primaryVariantData.color || '#32a852',
              size: primaryVariantData.size,
              bustSize: primaryVariantData.bustSize || "",
              bottomLength: primaryVariantData.bottomLength || "",
              stock: +primaryVariantData.stock,
              priceDetails: {
                actualPrice: +primaryVariantData.priceDetails.actualPrice,
                offerPercentage: +primaryVariantData.priceDetails.offerPercentage || 0,
                strikeAmount: +primaryVariantData.priceDetails.strikeAmount,
                price: +primaryVariantData.priceDetails.price,
              },
              images: images,
              sku: primaryVariantData.sku.toUpperCase(),
              isPrimary: true,
              isActive: true
            });

            await primaryVariantDoc.save();

            // Update product with primary variant reference
            newProduct.primaryVariant = primaryVariantDoc._id;
            await newProduct.save();
          } else {
            // Rollback: delete the product if no images were uploaded
            await Product.findByIdAndDelete(newProduct._id);
            return {
              status: false,
              message: "Failed to upload variant images",
            };
          }
        }

        // Return success response
        return {
          status: true,
          message: "Product created successfully",
          data: {
            productId: newProduct._id,
            product: newProduct
          }
        };

      } catch (error: any) {
        console.error("Error creating product:", error);
        set.status = 500;
        // Handle Mongoose validation errors
        if (error.name === 'ValidationError') {
          const validationErrors = Object.values(error.errors).map((err: any) => err.message);
          return {
            status: false,
            message: "Validation error: " + validationErrors.join(', '),
          };
        }

        // Handle duplicate key errors
        if (error.code === 11000) {
          const field = Object.keys(error.keyPattern)[0];
          set.status = 400;
          return {
            status: false,
            message: `Duplicate ${field}: This ${field} already exists`,
          };
        }
        set.status = 500;
        return {
          status: false,
          message: "Error creating product: " + error.message,
          error: error.message,
        };
      }
    },
    {
      body: t.Object({
        productDetails: t.String(),
        primaryVariant: t.String(),
        primaryVariantImages: t.Files(),
        sizeChartImage: t.Optional(t.File()),
      }),
      detail: {
        summary: "Create a new product with variants",
      },
    }
  )

  // Get single product with variants
  .get(
    "/:id",
    async ({ params, query, set }) => {
      try {
        const { id } = params;
        const page = Number(query.page) || 1;
        const limit = Number(query.limit) || 10;
        const skip = (page - 1) * limit;

        // Fetch product with primary variant
        const product = await Product.findById(id).populate('primaryVariant').lean();

        console.log(product, 'fetched product');

        if (!product) {
          return {
            message: "Product not found",
            status: false,
          };
        }

        // Count total active variants
        const totalVariants = await ProductVariant.countDocuments({
          productId: id,
          isActive: true,
        });

        // Fetch paginated variants
        const variants = await ProductVariant.find({
          productId: id,
          isActive: true,
          isDeleted: false
        })
          .sort({ createdAt: -1 }) // Optional: newest first
          .skip(skip)
          .limit(limit)
          .lean();

        return {
          message: "Product Fetched Successfully",
          status: true,
          data: {
            product,
            variants,
            pagination: {
              page,
              limit,
              totalVariants,
              totalPages: Math.ceil(totalVariants / limit),
            },
          },
        };
      } catch (error: any) {
        console.error("Error fetching product:", error);
        set.status = 500;
        return {
          error: error.message,
          status: false,
          message: "Error fetching product",
        };
      }
    },
    {
      params: t.Object({ id: t.String() }),
      query: t.Object({
        page: t.Optional(t.Numeric()),
        limit: t.Optional(t.Numeric()),
      }),
      detail: {
        description: "Get a product by id with paginated active variants",
        summary: "Get product with variants (paginated)",
      },
    }
  )

  .put(
    "/:id",
    async ({ params, body }) => {
      const { id } = params;
      const {
        productDetails,
        primaryVariant,
        sizeChartImage,
        primaryVariantImages
      } = body;

      console.log(body, 'update body');

      try {
        // Validate MongoDB ObjectId
        if (!id || !Types.ObjectId.isValid(id)) {
          return {
            status: false,
            message: "Invalid product ID",
          };
        }

        // Check if product exists
        const existingProduct = await Product.findById(id);
        if (!existingProduct) {
          return {
            status: false,
            message: "Product not found",
          };
        }

        // Parse JSON strings if provided
        let product;
        let primaryVariantData;

        if (productDetails) {
          try {
            product = JSON.parse(productDetails);
          } catch (parseError) {
            return {
              status: false,
              message: "Invalid JSON format for productDetails",
            };
          }

          // Validate product fields if being updated
          if (product.brandName !== undefined && !product.brandName.trim()) {
            return {
              status: false,
              message: "Brand name cannot be empty",
            };
          }

          if (product.productName !== undefined && !product.productName.trim()) {
            return {
              status: false,
              message: "Product name cannot be empty",
            };
          }

          if (product.description !== undefined && !product.description.trim()) {
            return {
              status: false,
              message: "Description cannot be empty",
            };
          }

          if (product.category !== undefined && !product.category) {
            return {
              status: false,
              message: "Category is required",
            };
          }

          if (product.productCode !== undefined && !product.productCode.trim()) {
            return {
              status: false,
              message: "Product code cannot be empty",
            };
          }

          // Validate numeric fields
          if (product.gst !== undefined) {
            if (isNaN(+product.gst) || +product.gst < 0 || +product.gst > 100) {
              return {
                status: false,
                message: "GST must be a number between 0 and 100",
              };
            }
          }

          if (product.ratings !== undefined) {
            if (isNaN(+product.ratings) || +product.ratings < 0 || +product.ratings > 5) {
              return {
                status: false,
                message: "Ratings must be a number between 0 and 5",
              };
            }
          }

          // Update product fields
          if (product.brandName !== undefined) existingProduct.brandName = product.brandName;
          if (product.productName !== undefined) existingProduct.productName = product.productName;
          if (product.description !== undefined) existingProduct.description = product.description;
          if (product.category !== undefined) existingProduct.category = product.category;
          if (product.productCode !== undefined) existingProduct.productCode = product.productCode;
          if (product.pattern !== undefined) existingProduct.pattern = product.pattern;
          if (product.style !== undefined) existingProduct.style = product.style;
          if (product.gst !== undefined) existingProduct.gst = +product.gst;
          if (product.cancelOption !== undefined) existingProduct.cancelOption = product.cancelOption;
          if (product.returnAndRefund !== undefined) existingProduct.returnAndRefund = product.returnAndRefund;
          if (product.ratings !== undefined) existingProduct.ratings = +product.ratings;
          if (product.isActive !== undefined) existingProduct.isActive = product.isActive;
        }

        // Handle size chart image update
        if (sizeChartImage) {
          const { ok: sizeChartOk, filename: sizeChartFilename, url: sizeChartUrl } = await saveFile(
            sizeChartImage,
            "products",
            id
          );

          if (sizeChartOk) {
            existingProduct.sizeChartImage = sizeChartUrl || sizeChartFilename;
          }
        }

        await existingProduct.save();

        // Handle primary variant update
        if (primaryVariant) {
          try {
            primaryVariantData = JSON.parse(primaryVariant);
          } catch (parseError) {
            return {
              status: false,
              message: "Invalid JSON format for primaryVariant",
            };
          }

          // Validate primary variant fields if being updated
          if (primaryVariantData.color !== undefined && !primaryVariantData.color.trim()) {
            return {
              status: false,
              message: "Color cannot be empty",
            };
          }

          if (primaryVariantData.size !== undefined && !primaryVariantData.size.trim()) {
            return {
              status: false,
              message: "Size cannot be empty",
            };
          }

          if (primaryVariantData.sku !== undefined && !primaryVariantData.sku.trim()) {
            return {
              status: false,
              message: "SKU cannot be empty",
            };
          }

          if (primaryVariantData.stock !== undefined) {
            if (isNaN(+primaryVariantData.stock) || +primaryVariantData.stock < 0) {
              return {
                status: false,
                message: "Stock must be a non-negative number",
              };
            }
          }

          // Validate price details if provided
          if (primaryVariantData.priceDetails) {
            const { actualPrice, price, strikeAmount, offerPercentage } = primaryVariantData.priceDetails;

            if (actualPrice !== undefined) {
              if (isNaN(+actualPrice) || +actualPrice < 0) {
                return {
                  status: false,
                  message: "Actual price must be a non-negative number",
                };
              }
            }

            if (price !== undefined) {
              if (isNaN(+price) || +price < 0) {
                return {
                  status: false,
                  message: "Price must be a non-negative number",
                };
              }
            }

            if (strikeAmount !== undefined) {
              if (isNaN(+strikeAmount) || +strikeAmount < 0) {
                return {
                  status: false,
                  message: "Strike amount must be a non-negative number",
                };
              }
            }

            if (offerPercentage !== undefined) {
              if (isNaN(+offerPercentage) || +offerPercentage < 0 || +offerPercentage > 100) {
                return {
                  status: false,
                  message: "Offer percentage must be a number between 0 and 100",
                };
              }
            }
          }

          // Find existing primary variant
          const existingPrimaryVariant = await ProductVariant.findOne({
            productId: id,
            isPrimary: true
          });

          if (!existingPrimaryVariant) {
            return {
              status: false,
              message: "Primary variant not found",
            };
          }

          // Upload new variant images if provided
          let newImages: string[] = [];
          if (primaryVariantImages && primaryVariantImages.length > 0) {
            const uploadVariantImages = primaryVariantImages.map(async (image: any) => {
              const { ok, filename, url } = await saveFile(image, "products", id);
              if (ok) {
                const imageUrl = url || filename;
                newImages.push(imageUrl);
                return { url: imageUrl };
              }
              return null;
            });

            await Promise.all(uploadVariantImages);
          }

          // Update variant fields
          if (primaryVariantData.color !== undefined) {
            existingPrimaryVariant.color = primaryVariantData.color;
          }
          if (primaryVariantData.size !== undefined) {
            existingPrimaryVariant.size = primaryVariantData.size;
          }
          if (primaryVariantData.bustSize !== undefined) {
            existingPrimaryVariant.bustSize = primaryVariantData.bustSize;
          }
          if (primaryVariantData.bottomLength !== undefined) {
            existingPrimaryVariant.bottomLength = primaryVariantData.bottomLength;
          }
          if (primaryVariantData.stock !== undefined) {
            existingPrimaryVariant.stock = +primaryVariantData.stock;
          }
          if (primaryVariantData.sku !== undefined) {
            existingPrimaryVariant.sku = primaryVariantData.sku.toUpperCase();
          }
          if (primaryVariantData.isActive !== undefined) {
            existingPrimaryVariant.isActive = primaryVariantData.isActive;
          }

          // Update price details
          if (primaryVariantData.priceDetails) {
            if (primaryVariantData.priceDetails.actualPrice !== undefined) {
              existingPrimaryVariant.priceDetails.actualPrice = +primaryVariantData.priceDetails.actualPrice;
            }
            if (primaryVariantData.priceDetails.offerPercentage !== undefined) {
              existingPrimaryVariant.priceDetails.offerPercentage = +primaryVariantData.priceDetails.offerPercentage;
            }
            if (primaryVariantData.priceDetails.strikeAmount !== undefined) {
              existingPrimaryVariant.priceDetails.strikeAmount = +primaryVariantData.priceDetails.strikeAmount;
            }
            if (primaryVariantData.priceDetails.price !== undefined) {
              existingPrimaryVariant.priceDetails.price = +primaryVariantData.priceDetails.price;
            }
          }

          // Update images (append new images to existing ones or replace based on your logic)
          if (newImages.length > 0) {
            // Option 1: Replace all images
            // existingPrimaryVariant.images = newImages;

            // Option 2: Append to existing images
            existingPrimaryVariant.images = [...existingPrimaryVariant.images, ...newImages];
          }

          await existingPrimaryVariant.save();
        }

        // Fetch updated product with variant details
        const updatedProduct = await Product.findById(id).populate('primaryVariant');

        return {
          status: true,
          message: "Product updated successfully",
          data: {
            product: updatedProduct
          }
        };

      } catch (error: any) {
        console.error("Error updating product:", error);

        // Handle Mongoose validation errors
        if (error.name === 'ValidationError') {
          const validationErrors = Object.values(error.errors).map((err: any) => err.message);
          return {
            status: false,
            message: "Validation error: " + validationErrors.join(', '),
          };
        }

        // Handle duplicate key errors
        if (error.code === 11000) {
          const field = Object.keys(error.keyPattern)[0];
          return {
            status: false,
            message: `Duplicate ${field}: This ${field} already exists`,
          };
        }

        return {
          status: false,
          message: "Failed to update product: " + error.message,
          error: error.message,
        };
      }
    },
    {
      body: t.Object({
        productDetails: t.Optional(t.String()),
        primaryVariant: t.Optional(t.String()),
        primaryVariantImages: t.Optional(t.Files()),
        sizeChartImage: t.Optional(t.File()),
      }),
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        summary: "Update an existing product and its primary variant",
      },
    }
  )
  .patch('/toggle-active/:id', async ({ params }) => {
    const { id } = params;

    try {
      const product = await Product.findById(id);
      if (!product) {
        return {
          status: false,
          message: "Product not found",
        };
      }

      product.isActive = !product.isActive;
      await product.save();
      const message = product.isActive ? "Product activated successfully" : "Product deactivated successfully";
      return {
        status: true,
        message,
        data: {
          product,
        },
      };
    } catch (error: any) {
      console.error("Error updating product:", error);
      return {
        status: false,
        message: "Failed to update product: " + error.message,
        error: error.message,
      };
    }
  },
    {
      params: t.Object({ id: t.String() }),
      detail: {
        summary: "Toggle product active status",
      },
    })

  .delete(
    "/:id",
    async ({ params, query }) => {
      try {
        const { id } = params;
        const { permanent = "false", reEnable, type } = query;

        const product = await Product.findById(id);
        if (!product) {
          return {
            message: "Product not found",
            status: false
          };
        }

        if (reEnable !== undefined) {
          if (reEnable === "0") {
            await Product.findByIdAndUpdate(id, {
              isActive: true,
              disabledUntil: null
            });

            return {
              message: "Product activated successfully",
              status: true
            };
          } else {
            // Disable product for specific duration
            let disabledUntil = null;

            if (type === 'date') {
              // Disable for X days
              const disableDays = parseInt(reEnable as string);
              disabledUntil = dayjs().add(disableDays, 'day').toDate();
            } else if (type === 'time') {
              // Disable until specific time
              const [hours, minutes] = (reEnable as string).split(':').map(Number);
              disabledUntil = dayjs()
                .set('hour', hours)
                .set('minute', minutes)
                .set('second', 0)
                .toDate();

              // If the time has already passed today, set for tomorrow
              if (dayjs(disabledUntil).isBefore(dayjs())) {
                disabledUntil = dayjs(disabledUntil).add(1, 'day').toDate();
              }
            }

            await Product.findByIdAndUpdate(id, {
              isActive: false,
              disabledUntil
            });

            return {
              message: `Product disabled ${type === 'date' ? `for ${reEnable} days` : `until ${reEnable}`}`,
              status: true
            };
          }
        }

        // Handle permanent deletion
        if (permanent === "true") {
          // Permanent delete - remove product and all its variants
          await Product.findByIdAndDelete(id);
          await ProductVariant.deleteMany({ productId: id });

          return {
            message: "Product permanently deleted successfully",
            status: true
          };
        } else {
          // Soft delete
          await Product.findByIdAndUpdate(id, {
            isDeleted: true,
            isActive: false,
            deletedAt: new Date()
          });

          // Also soft delete all variants
          await ProductVariant.updateMany(
            { productId: id },
            {
              isDeleted: true,
              isActive: false,
              deletedAt: new Date()
            }
          );

          return {
            message: "Product moved to trash successfully",
            status: true
          };
        }
      } catch (error: any) {
        console.error("Error deleting product:", error);
        return {
          message: "Failed to delete product",
          status: false,
          error: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String()
      }),
      query: t.Object({
        permanent: t.Optional(t.String({ default: "false" })),
        reEnable: t.Optional(t.String()),
        type: t.Optional(t.String())
      }),
      detail: {
        summary: "Delete a product (soft delete, permanent delete, or disable/enable)",
        description: `
          Delete operations:
          - Soft delete: permanent=false (default)
          - Permanent delete: permanent=true
          - Activate product: reEnable=0
          - Disable product: reEnable=<days|time> with type=<date|time>
        `
      }
    }
  )

  .delete('/size-chart-image', async ({ query, set }) => {
    const { productId, key } = query;
    console.log(key, productId, 'ddff')
    try {
      if (!productId) {
        set.status = 400;
        return {
          message: "Product ID is required",
          status: false
        };
      }

      const product = await Product.findById(productId);
      if (!product) {
        set.status = 404;
        return {
          message: "Product not found",
          status: false
        };
      }

      if (!product.sizeChartImage) {
        set.status = 400;
        return {
          message: "No size chart image to delete",
          status: false
        };
      }

      // Delete file from S3
      const deleteResult = await deleteFile(key);
      console.log('Delete result:', deleteResult);

      // Remove reference from product
      product.sizeChartImage = undefined;
      await product.save();

      set.status = 200;
      return {
        message: "Size chart image deleted successfully",
        status: true
      };
    } catch (error) {
      console.error(error);
      set.status = 500;
      return {
        message: "Failed to delete size chart image",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }, {
    query: t.Object({
      productId: t.String(),
      key: t.String()
    }),
    detail: {
      summary: "Delete size chart image of a product",
      description: "Delete size chart image of a product",
      tags: ["product", "size-chart"]
    }
  })

  .post('add-variant/:productId', async ({ params, body, set }) => {
    const { productId } = params;
    const { variant, files, keepImages } = body;
    console.log(files);

    try {
      if (!productId) {
        set.status = 400;
        return {
          message: "Product ID is required",
          status: false
        };
      }

      if (!variant) {
        set.status = 400;
        return {
          message: "Variant is required",
          status: false
        };
      }

      const product = await Product.findById(productId);
      if (!product) {
        set.status = 404;
        return {
          message: "Product not found",
          status: false
        };
      }

      let parsedVariant;
      try {
        parsedVariant = JSON.parse(variant);
        // Handle potential double-stringified input
        if (typeof parsedVariant === "string") {
          parsedVariant = JSON.parse(parsedVariant);
        }
      } catch (error) {
        set.status = 400;
        return {
          message: "Invalid variant JSON format",
          status: false
        };
      }

      if (!parsedVariant || typeof parsedVariant !== "object") {
        set.status = 400;
        return {
          message: "Variant must be a valid JSON object",
          status: false
        };
      }
      console.log(parsedVariant)
      // Validate required fields
 

      const existingVariant = await ProductVariant.findOne({
        productId: product._id,
        color: parsedVariant.color,
        size: parsedVariant.size
      });

      if (existingVariant) {
        set.status = 400;
        let message = existingVariant.size === parsedVariant.size ? "Variant already exists with the same size" : "Variant already exists with the same color";
        if (existingVariant.size === parsedVariant.size && existingVariant.color === parsedVariant.color) {
          message = "Variant already exists with the same color and size";
        }
        return {
          message,
          status: false
        };
      }

      // Process files and wait for all saveFile operations to complete
      const imagePromises = files?.map(async (file) => {
        const { ok, filename, url } = await saveFile(file, "products", `${productId}`);
        console.log('camed', filename);
        return ok ? url || filename : null;
      }) || [];
      const images = (await Promise.all(imagePromises)).filter((filename): filename is string => filename !== null);
      console.log("images", images);

      console.log("parsedVariant", parsedVariant);

      let existingImages = [];
      if (keepImages) {
        const parsedImages = JSON.parse(keepImages);
        console.log(parsedImages, "parsedImages");
        existingImages = parsedImages.map((image: string) => image);
      }

      const newVariant = await ProductVariant.create({
        productId: product._id,
        color: parsedVariant.color,
        size: parsedVariant.size,
        bustSize: parsedVariant.bustSize || "",
        bottomLength: parsedVariant.bottomLength || "",
        stock: +parsedVariant.stock,
        weight: +parsedVariant.weight,
        priceDetails: {
          actualPrice: +parsedVariant.priceDetails.actualPrice,
          offerPercentage: +parsedVariant.priceDetails.offerPercentage || 0,
          strikeAmount: +parsedVariant.priceDetails.strikeAmount,
          price: +parsedVariant.priceDetails.price
        },
        images: [...existingImages, ...images],
        sku: parsedVariant.sku.toUpperCase(),
        isPrimary: parsedVariant.isPrimary || false
      });

      if (newVariant.isPrimary) {
        const prevPrimaryVariant = await ProductVariant.findOne({ productId: product._id, _id: product.primaryVariant });
        if (prevPrimaryVariant) {
          prevPrimaryVariant.isPrimary = false;
          await prevPrimaryVariant.save();
        }
        product.primaryVariant = newVariant._id;
      }
      await product.save();

      set.status = 200;
      return {
        message: "Variant added successfully",
        data: newVariant,
        status: true
      };
    } catch (error: any) {
      console.error(error);
      set.status = 500;
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        set.status = 400;
        return {
          status: false,
          message: `Duplicate ${field}: This ${field} already exists`,
        };
      }
      return {
        message: "Failed to add variant",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }, {
    body: t.Object({
      variant: t.String(),
      files: t.Optional(t.Files()),
      keepImages: t.Optional(t.String())
    }),
    params: t.Object({
      productId: t.String()
    }),
    detail: {
      summary: "Add a variant to a product",
      description: "Add a variant to a product",
      tags: ["product", "variant"]
    }
  })

  .put('update-variant/:productId/:variantId', async ({ params, body, set }) => {
    const { productId, variantId } = params;
    const { variant, files } = body;
    console.log(files);

    try {
      if (!productId) {
        set.status = 400;
        return {
          message: "Product ID is required",
          status: false
        };
      }

      if (!variant) {
        set.status = 400;
        return {
          message: "Variant is required",
          status: false
        };
      }

      const product = await Product.findById(productId);
      if (!product) {
        set.status = 404;
        return {
          message: "Product not found",
          status: false
        };
      }

      let parsedVariant;
      try {
        parsedVariant = JSON.parse(variant);
        // Handle potential double-stringified input
        if (typeof parsedVariant === "string") {
          parsedVariant = JSON.parse(parsedVariant);
        }
      } catch (error) {
        set.status = 400;
        return {
          message: "Invalid variant JSON format",
          status: false
        };
      }

      if (!parsedVariant || typeof parsedVariant !== "object") {
        set.status = 400;
        return {
          message: "Variant must be a valid JSON object",
          status: false
        };
      }
      console.log(parsedVariant)
      // Validate required fields
      if (
        !parsedVariant.color ||
        !parsedVariant.size ||
        parsedVariant.stock < 0 ||
        !parsedVariant.weight ||
        !parsedVariant.sku ||
        !parsedVariant.priceDetails ||
        !parsedVariant.priceDetails.actualPrice ||
        !parsedVariant.priceDetails.strikeAmount ||
        parsedVariant.priceDetails.price < 0
      ) {
        set.status = 400;
        return {
          message: "Missing required variant fields",
          status: false
        };
      }

      const existingVariant = await ProductVariant.findOne({
        productId: product._id,
        color: parsedVariant.color,
        size: parsedVariant.size
      });

      if (existingVariant) {
        set.status = 400;
        let message = existingVariant.size === parsedVariant.size ? "Variant already exists with the same size" : "Variant already exists with the same color";
        if (existingVariant.size === parsedVariant.size && existingVariant.color === parsedVariant.color) {
          message = "Variant already exists with the same color and size";
        }
        return {
          message,
          status: false
        };
      }

      // Process files and wait for all saveFile operations to complete
      const imagePromises = files?.map(async (file) => {
        const { ok, filename, url } = await saveFile(file, "products", `${productId}`);
        console.log('camed', filename);
        return ok ? url || filename : null;
      }) || [];
      const images = (await Promise.all(imagePromises)).filter((filename): filename is string => filename !== null);
      console.log("images", images);

      console.log("parsedVariant", parsedVariant);

      const newVariant = await ProductVariant.create({
        productId: product._id,
        color: parsedVariant.color,
        size: parsedVariant.size,
        bustSize: parsedVariant.bustSize || "",
        bottomLength: parsedVariant.bottomLength || "",
        stock: +parsedVariant.stock,
        weight: +parsedVariant.weight,
        priceDetails: {
          actualPrice: +parsedVariant.priceDetails.actualPrice,
          offerPercentage: +parsedVariant.priceDetails.offerPercentage || 0,
          strikeAmount: +parsedVariant.priceDetails.strikeAmount,
          price: +parsedVariant.priceDetails.price
        },
        images,
        sku: parsedVariant.sku.toUpperCase(),
        isPrimary: parsedVariant.isPrimary || false
      });

      if (newVariant.isPrimary) {
        const prevPrimaryVariant = await ProductVariant.findOne({ productId: product._id, _id: product.primaryVariant });
        if (prevPrimaryVariant) {
          prevPrimaryVariant.isPrimary = false;
          await prevPrimaryVariant.save();
        }
        product.primaryVariant = newVariant._id;
      }
      await product.save();

      set.status = 200;
      return {
        message: "Variant added successfully",
        data: newVariant,
        status: true
      };
    } catch (error: any) {
      console.error(error);
      set.status = 500;
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        set.status = 400;
        return {
          status: false,
          message: `Duplicate ${field}: This ${field} already exists`,
        };
      }
      return {
        message: "Failed to add variant",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }, {
    body: t.Object({
      variant: t.String(),
      files: t.Files()
    }),
    params: t.Object({
      productId: t.String()
    }),
    detail: {
      summary: "Add a variant to a product",
      description: "Add a variant to a product",
      tags: ["product", "variant"]
    }
  })

  .put('update-variant/:productId/:variantId', async ({ params, body, set }) => {
    const { productId, variantId } = params;
    const { variant, files } = body;
    try {
      if (!productId) {
        set.status = 400;
        return {
          message: "Product ID is required",
          status: false
        };
      }

      if (!variantId) {
        set.status = 400;
        return {
          message: "Variant ID is required",
          status: false
        };
      }

      const variantToUpdate = await ProductVariant.findById({ _id: variantId, productId });
      if (!variantToUpdate) {
        set.status = 404;
        return {
          message: "Variant not found",
          status: false
        };
      }

      let parsedVariant = JSON.parse(variant);

      if (typeof parsedVariant !== "object") {
        parsedVariant = JSON.parse(parsedVariant);
      }

      if (!parsedVariant) {
        set.status = 400;
        return {
          message: "Invalid variant JSON format",
          status: false
        };
      }

      if (
        !parsedVariant.color ||
        !parsedVariant.size ||
        parsedVariant.stock < 0 ||
        !parsedVariant.weight ||
        !parsedVariant.sku ||
        !parsedVariant.priceDetails ||
        parsedVariant.priceDetails.actualPrice < 0 ||
        parsedVariant.priceDetails.strikeAmount < 0 ||
        parsedVariant.priceDetails.price < 0
      ) {
        set.status = 400;
        return {
          message: "Missing required variant fields",
          status: false
        };
      }
      const existingVariantWithSameSizeOrColor = await ProductVariant.findOne({
        productId: productId,
        color: parsedVariant.color,
        size: parsedVariant.size
      });

      if (existingVariantWithSameSizeOrColor && existingVariantWithSameSizeOrColor._id.toString() !== variantId) {
        set.status = 400;
        let message = existingVariantWithSameSizeOrColor.size === parsedVariant.size ? "Variant already exists with the same size" : "Variant already exists with the same color";
        if (existingVariantWithSameSizeOrColor.size === parsedVariant.size && existingVariantWithSameSizeOrColor.color === parsedVariant.color) {
          message = "Variant already exists with the same color and size";
        }
        return {
          message,
          status: false
        };
      }
      const imagePromises = files?.map(async (file) => {
        const { ok, filename, url } = await saveFile(file, "products", `${productId}`);
        return ok ? url || filename : null;
      }) || [];
      const images = (await Promise.all(imagePromises)).filter((filename): filename is string => filename !== null);

      variantToUpdate.color = parsedVariant.color;
      variantToUpdate.size = parsedVariant.size;
      variantToUpdate.bustSize = parsedVariant.bustSize || "";
      variantToUpdate.bottomLength = parsedVariant.bottomLength || "";
      variantToUpdate.stock = +parsedVariant.stock;
      variantToUpdate.weight = +parsedVariant.weight;
      variantToUpdate.priceDetails.actualPrice = +parsedVariant.priceDetails.actualPrice;
      variantToUpdate.priceDetails.offerPercentage = +parsedVariant.priceDetails.offerPercentage || 0;
      variantToUpdate.priceDetails.strikeAmount = +parsedVariant.priceDetails.strikeAmount;
      variantToUpdate.priceDetails.price = +parsedVariant.priceDetails.price;
      variantToUpdate.images = [...variantToUpdate.images, ...images];
      variantToUpdate.sku = parsedVariant.sku.toUpperCase();
      variantToUpdate.isPrimary = parsedVariant.isPrimary || false;

      if (variantToUpdate.isPrimary) {
        const product = await Product.findById(productId);

        if (product) {
          product.primaryVariant = variantToUpdate._id;
          await product.save();

          const prevPrimaryVariant = await ProductVariant.findOne({ productId: product._id, _id: { $ne: variantToUpdate._id }, isPrimary: true });
          if (prevPrimaryVariant) {
            prevPrimaryVariant.isPrimary = false;
            await prevPrimaryVariant.save();
          }
        }
      }

      await variantToUpdate.save();
      set.status = 200;
      return {
        message: "Variant updated successfully",
        data: variantToUpdate,
        status: true
      };
    } catch (error: any) {
      console.error(error)
      set.status = 500;
      if (error.code === 11000) {
        const field = Object.keys(error.keyPattern)[0];
        set.status = 400;
        return {
          status: false,
          message: `Duplicate ${field}: This ${field} already exists`,
        };
      }
      return {
        message: "Failed to update variant",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  },
    {
      body: t.Object({
        variant: t.String(),
        files: t.Optional(t.Files()),
      }),
      params: t.Object({
        productId: t.String(),
        variantId: t.String(),
      }),
    })

  .delete("/delete-variant/:productId/:variantId", async ({ params, set }) => {
    const { productId, variantId } = params;
    try {
      if (!productId) {
        set.status = 400;
        return {
          message: "Product ID is required",
          status: false
        };
      }

      if (!variantId) {
        set.status = 400;
        return {
          message: "Variant ID is required",
          status: false
        };
      }

      const variantToDelete = await ProductVariant.findOneAndUpdate({
        _id: variantId,
        productId: productId
      }, {
        isActive: false,
        isDeleted: true,
      }, {
        new: true
      })
      if (!variantToDelete) {
        set.status = 404;
        return {
          message: "Variant not found",
          status: false
        };
      }

      set.status = 200;
      return {
        message: "Variant deleted successfully",
        data: variantToDelete,
        status: true
      };
    } catch (error) {
      console.error(error)
      set.status = 500;
      return {
        message: "Failed to delete variant",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }, {
    params: t.Object({
      productId: t.String(),
      variantId: t.String(),
    })
  })

  .delete("variant-image/:productId/:variantId", async ({ params, set, query }) => {
    const { productId, variantId } = params;
    const { key } = query

    try {
      if (!productId) {
        set.status = 400;
        return {
          message: "Product ID is required",
          status: false
        };
      }

      if (!variantId) {
        set.status = 400;
        return {
          message: "Variant ID is required",
          status: false
        };
      }

      if (!key) {
        set.status = 400;
        return {
          message: "Image key is required",
          status: false
        };
      }

      const variant = await ProductVariant.findOne({ _id: variantId, productId });
      if (!variant) {
        set.status = 404;
        return {
          message: "Variant not found",
          status: false
        };
      }

      if (variant) {
        const baseUrl = `https://${bucketName}.s3.${bucketRegion}.amazonaws.com`;
        const fullUrl = `${baseUrl}/${key}`;
        const { ok } = await deleteFile(key);
        if (ok) {
          const imageIndex = variant.images.findIndex((image) => image === fullUrl);
          if (imageIndex !== -1) {
            variant.images.splice(imageIndex, 1);
            await variant.save();
            set.status = 200;
            return {
              message: "Image deleted successfully",
              data: variant,
              status: true
            };
          }
        }

      }

    } catch (error) {
      console.log(error)
      set.status = 500;
      return {
        message: "Failed to delete image",
        status: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }, {
    params: t.Object({
      productId: t.String(),
      variantId: t.String(),
    }),
    query: t.Object({
      key: t.String()
    })
  })