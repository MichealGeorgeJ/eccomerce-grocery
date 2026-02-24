import { SellerConfigModel } from "@/models/config-model";
import Elysia, { t } from "elysia";

export const SellerconfigController = new Elysia({
  prefix: "/sellerConfig",
  detail: {
    tags: ["Admin - Seller  Config"],
  },
})
  .post(
    "/",
    async ({ body }) => {
      try {
        const { seller_name, seller_add, pickup_location } = body;

        const config = await SellerConfigModel.findOne();


        if (!config) {
          await SellerConfigModel.create({
            seller_name,
            seller_add,
            pickup_location,
          });
          return {
            message: "Config created successfully",
            status: true,
            data: {
              seller_name,
              seller_add,
              pickup_location
            },
          };
        }

        await SellerConfigModel.updateOne(
          {},
          {
            $set: {
              seller_name,
              seller_add,
              pickup_location
            },
          }
        );

        return {
          message: "Config updated successfully",
          status: true,
          data: {
            seller_name,
            seller_add,
            pickup_location
          },
        };
      } catch (error) {
        console.error(error);
        return {
          error,
        };
      }
    },
    {
      body: t.Object({
        seller_name: t.String({
          default: 0,
        }),
        seller_add: t.String({
          default: 0,
        }),
        pickup_location: t.String({
          default: 0,
        }),
      }),
      detail: {
        summary: "Update Seller Conifig",
      },
    }
  )
  .get(
    "/",
    async ({ }) => {
      const config = await SellerConfigModel.findOne();

      return {
        message: "Config fetched successfully",
        status: true,
        data: config,
      };
    },
    {
      detail: {
        summary: "Get Config",
      },
    }
  );
