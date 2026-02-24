import { PasetoUtil } from "@/lib/paseto";
import Elysia from "elysia";
import { authController } from "./adminauth-controller";
import { bannerController } from "./banner-controller";
import { productCategoryController } from "./category-controller";
import { couponController } from "./coupon-controller";
import { faqsController } from "./faqs-controller";
import { adminOrderController } from "./order-controller";
import { productsController } from "./products-controller";
import { termsAndConditionsController } from "./termsandconditions-controller";
import { brandController } from "./brands-controller";
import { shipmentController } from "./shipment-controller";
import { SellerconfigController } from "./seller-config-controller";

const adminController = new Elysia({
  prefix: "/admin",
})
  .use(authController)
  .use(productsController)
  .state("id", "")
  .state("mobile", "")
  .state("role", "")
  // .onBeforeHandle(async ({ cookie, set, store }) => {
  //   let pasetoToken: any = cookie.ecommerce_access_token_admin!.value ?? "";

  //   if (!pasetoToken) {
  //     set.status = 401;
  //     return {
  //       message: "Unauthorized",
  //     };
  //   }

  //   if (!pasetoToken.startsWith("v4.local.")) {
  //     set.status = 401;
  //     return {
  //       message: "Unauthorized",
  //     };
  //   }

  //   const payload: any = await PasetoUtil.decodePaseto(pasetoToken, true);

  //   if (!payload) {
  //     set.status = 401;
  //     return {
  //       message: "Unauthorized",
  //     };
  //   }
  //   console.log(payload)
  //   store["id"] = payload.payload?.id;
  //   store["mobile"] = payload.payload?.mobile;
  //   store["role"] = payload.payload?.role;

  // })
  .use(bannerController)
  .use(productCategoryController)
  .use(faqsController)
  .use(couponController)
  .use(adminOrderController)
  .use(termsAndConditionsController)
  .use(brandController)
  .use(shipmentController)
  .use(SellerconfigController)


export { adminController };
