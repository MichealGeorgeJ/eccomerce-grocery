import Elysia from "elysia";
import { addressController } from "./address-controller";
import { bannerController } from "./banner-controller";
import { cartController } from "./cart-controller";
import { categoriesController } from "./categories-controller";
import { couponController } from "./coupons-controller";
import { userfaqsController } from "./faq-controller";
import { favoritesController } from "./favorites-controller";
import { fileController } from "./file-controller";
import { notificationController } from "./notification-controller";
import { userOrderController } from "./order-controller";
import { productController } from "./product-controller";
import { userController } from "./user-controller";
import { privacyPolicyController } from "./user-privacypolicy-controller";
import { termsandconditionsController } from "./user-termsandconditions";
import { usersAuthController } from "./userauth-controller";
import { brandController } from "./brand-controller";
import { PasetoUtil } from "@/lib/paseto";
import { courierController } from "./courier-controller";

const userBaseController = new Elysia({
  prefix: "/user",
})
  .use(usersAuthController)
  .use(bannerController)
  .use(productController)
  .use(categoriesController)
  .use(fileController)
  .use(brandController)
  .state("id", "")
  .state("mobile", "")
  .state("role", "")
  // .onBeforeHandle(async ({ headers, set, store, cookie }) => {
  //   const pasetoToken: any = cookie?.ecommerce_access_token?.value || headers["authorization"] as string | undefined;
  //   try {


  //     if (!pasetoToken) {
  //       set.status = 401;
  //       return {
  //         message: "Unauthorized",
  //       };
  //     }

  //     if (!pasetoToken.startsWith("v4.local.")) {
  //       set.status = 401;
  //       return {
  //         message: "Unauthorized",
  //       };
  //     }

  //     const payload: any = await PasetoUtil.decodePaseto(pasetoToken);

  //     if (!payload) {
  //       set.status = 401;
  //       return {
  //         message: "Unauthorized",
  //       };
  //     }
  //     console.log(payload)
  //     store["id"] = payload.payload?.id;
  //     store["mobile"] = payload.payload?.mobile;
  //     store["role"] = payload.payload?.role;
  //   } catch (error) {
  //     set.status = 401;
  //     return { message: "Unauthorized" };
  //   }
  // })
  .use(addressController)
  .use(userController)
  .use(userfaqsController)
  .use(favoritesController)
  .use(userOrderController)
  .use(cartController)
  .use(privacyPolicyController)
  .use(notificationController)
  .use(couponController)
  .use(termsandconditionsController)
  .use(courierController)


export { userBaseController };
