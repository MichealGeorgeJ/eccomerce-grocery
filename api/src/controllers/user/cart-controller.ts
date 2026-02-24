import { ProductVariant } from "@/models/product";
import { CartModel } from "@/models/user/cart-model";
import { Elysia, t } from "elysia";

export const cartController = new Elysia({
  prefix: "/cart",
  detail: {
    tags: ["User - Cart"],
  },
})
  .get('/:userId', async ({ set, params }) => {
    const { userId } = params;

    try {
      console.log(userId, 'userId');

      // Fetch cart items that follow the new schema (productId + variantId)
      let cartItems = await CartModel.find({
        userId,
        productId: { $exists: true },     // Only items with productId field (new format)
        variantId: { $exists: true }
      })
        .populate("productId variantId")
        .lean(); // Use .lean() for better performance since we're modifying data

      // For each cart item, find all variants with same productId and color
      const enrichedCartItems = await Promise.all(
        cartItems.map(async (item) => {
          const currentVariant = item.variantId;

          // Find all variants of the same product and same color
          const availableVariants = await ProductVariant.find({
            productId: item.productId._id,
            color: currentVariant?.color,
            isActive: true,
            // stock: { $gt: 0 } 
          })
            .select('size _id')
            .lean();

          // Extract available sizes as array of objects
          const availableSizes = availableVariants.map(v => ({
            size: v.size,
            _id: v._id
          }));

          // Attach to the cart item
          return {
            ...item,
            availableSizes // This is the new field you're asking for
          };
        })
      );



      if (!enrichedCartItems || enrichedCartItems.length === 0) {
        return {
          message: "Cart is empty",
          status: false
        };
      }

      return {
        message: "Cart fetched successfully",
        data: enrichedCartItems,
        status: true
      };

    } catch (error: any) {
      console.error("Error fetching cart:", error);
      set.status = 500;
      return {
        message: "Failed to fetch cart",
        status: false,
        error: error.message
      };
    }
  }, {
    params: t.Object({
      userId: t.String(),
    })
  })
  .post("/", async ({ body, set }) => {
    const { userId, productId, variantId, quantity } = body
    try {
      if (!userId || !productId || !variantId || !quantity) {
        set.status = 400
        return {
          message: "All fields are required",
          status: false
        }
      }

      const existingCart = await CartModel.findOne({ userId, productId, variantId })
      if (existingCart) {
        set.status = 400
        return {
          message: "Product already exists in cart",
          status: false
        }
      }

      await CartModel.create({
        userId,
        productId,
        variantId,
        quantity
      })
      return {
        message: "Product added to cart successfully",
        status: true
      }
    } catch (error) {
      set.status = 500
      return {
        message: "Failed to add product to cart",
        status: false
      }
    }
  }, {
    body: t.Object({
      userId: t.String(),
      productId: t.String(),
      variantId: t.String(),
      quantity: t.Number(),
    }),
  })
  .patch("/", async ({ params, body, set }) => {
    const { quantity, userId, productId, variantId } = body
    try {
      if (!userId || !productId || !variantId || !quantity) {
        set.status = 400
        return {
          message: "All fields are required",
          status: false
        }
      }

      const cart = await CartModel.findOne({
        userId,
        productId,
        variantId
      })
      if (!cart) {
        set.status = 404
        return {
          message: "Cart not found",
          status: false
        }
      }
      console.log(quantity, 'quantity')
      cart.quantity = quantity
      await cart.save()
      return {
        message: "Quantity updated successfully",
        status: true
      }
    } catch (error) {
      console.log(error)
      set.status = 500
      return {
        message: "Failed to update quantity",
        status: false
      }
    }
  },
    {
      body: t.Object({
        quantity: t.Number(),
        userId: t.String(),
        productId: t.String(),
        variantId: t.String(),
      })
    })
  .delete("/:id", async ({ params, set }) => {
    const { id } = params
    try {
      if (!id) {
        set.status = 400
        return {
          message: "All fields are required",
          status: false
        }
      }

      const cart = await CartModel.findByIdAndDelete(id)
      if (!cart) {
        set.status = 404
        return {
          message: "Cart not found",
          status: false
        }
      }

      return {
        message: "Cart deleted successfully",
        status: true
      }
    } catch (error) {
      console.log(error)
      set.status = 500
      return {
        message: "Failed to delete cart",
        status: false
      }
    }
  }, {
    params: t.Object({
      id: t.String(),
    })
  })
  .get('count', async ({ set, query }) => {
    const { userId } = query
    try {
      const count = await CartModel.countDocuments({ userId })
      return {
        message: "Cart count fetched successfully",
        count: count,
        status: true
      }
    } catch (error) {
      set.status = 500
      return {
        message: "Failed to fetch cart count",
        status: false,
        count: 0
      }
    }
  }, {
    query: t.Object({
      userId: t.String(),
    })
  })
  .put('/', async ({ body, set, query }) => {
    const { userId, newVariantId, existingVariantId, quantity } = body
    try {

      if (!userId || !newVariantId || !existingVariantId || !quantity) {
        set.status = 400
        return {
          message: "All fields are required",
          status: false
        }
      }
      const existingVariant = await CartModel.findOne({ userId, variantId: existingVariantId })
      if (!existingVariant) {
        set.status = 404
        return {
          message: "Cart not found",
          status: false
        }
      }

      const newVariant = await CartModel.create({
        userId,
        productId: existingVariant.productId,
        variantId: newVariantId,
        quantity
      })

      await CartModel.deleteOne({ userId, variantId: existingVariantId })
      return {
        message: "Size changed successfully",
        status: true
      }

    } catch (error) {
      set.status = 500
      return {
        message: "Failed to clear cart",
        status: false
      }
    }
  }, {
    body: t.Object({
      userId: t.String(),
      newVariantId: t.String(),
      existingVariantId: t.String(),
      quantity: t.Number(),
    })
  })