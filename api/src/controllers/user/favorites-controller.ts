/*************  ✨ Windsurf Command 🌟  *************/
import { Product } from "@/models/product";
import { User } from "@/models/user-model";
import { Favorites } from "@/models/user/favorites-model";
import { StoreType } from "@/types";
import { validateToken } from "@/lib/util";
import { add, format } from "date-fns";
import Elysia, { t } from "elysia";
import { isValidObjectId } from "mongoose";

export const favoritesController = new Elysia({
  prefix: "/favorites",
  detail: {
    tags: ["User - Favorites"],
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
})
  .post(
    "/",
    async ({ body, set, store }) => {

      const { productId , userId } = body; 

      console.log(body, "userId" )
      try {
        if (!userId) {
          set.status = 401;
          return {
            message: "Unauthorized",
          }
        }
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

        let message = "Product added to wishlist";
        const userFavorites = await Favorites.findOne({ userId });
        if (!userFavorites) {
          await Favorites.create({ userId, products: [productId] })
          message = "Product added to wishlist";
        } else {
          if (userFavorites.products.includes(productId)) {
            await Favorites.findOneAndUpdate({ userId }, { $pull: { products: productId } })
            message = "Product removed from wishlist";
          } else {
            await Favorites.findOneAndUpdate({ userId }, { $push: { products: productId } })
            message = "Product added to wishlist";
          }
        }

        return {
          message: message,
          status: true
        }

      } catch (error) {
        console.log(error)
        set.status = 500;
      }

    },
    { 
      detail: {
        summary: "Add / Remove a product to favorites",
        description: "Add or remove a product to user's favorites",
      },
    }
  )
  .get(
    "/",
    async ({ query, set, store }) => { 
      const { page = 1, limit = 10 , userId } = query;

      if (!userId) {
        set.status = 401;
        return { message: "Unauthorized", status: false };
      }

      try {
        const userFavorites = await Favorites.findOne({ userId })
          .select("products")
          .populate({
            path: "products",
            match: {
              isDeleted: false,
              isActive: true,
            },
            populate: {
              path: "primaryVariant",
              match: {
                isDeleted: false,
                isActive: true,
              },
            },
          })
          .lean()
          .exec();

        if (!userFavorites) {
          return {
            message: "No favorites found",
            status: true,
            data: [],

          };
        }


        const start = (page - 1) * limit;
        const end = start + limit;

        const paginatedProducts = userFavorites.products.slice(start, end);

        return {
          message: "Favorites fetched successfully",
          status: true,
          data: paginatedProducts,

        };
      } catch (error) {
        console.log(error);
        set.status = 500;
        return { message: "Internal server error", status: false };
      }
    },
    {
      query: t.Object({
        page: t.Optional(t.Numeric()),
        limit: t.Optional(t.Numeric()),
        userId: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get paginated favorite products",
        description: "Fetch the user's favorite products with pagination",
      },
    }
  )
