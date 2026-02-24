import { generateRandomString, generateReferCode } from "@/lib/util";
import Elysia, { redirect, t } from "elysia";
import { PasetoUtil } from "../../lib/paseto";
import { User } from "../../models/user-model";
import axios from "axios";
import { OtpCountModel } from "@/models/user/otpCount-model";
import { createPlainHashText, generateSecureHash, initiateICICIPayment, sortObject } from "@/lib/icici-PG";
import mongoose from "mongoose";
import { CartModel } from "@/models/user/cart-model";
import { Address } from "@/models/user/address-model";
import { PaymentModel, PaymentStatus } from "@/models/payment-model";
import { Product, ProductVariant } from "@/models/product";
import { OrderModel, StatusType } from "@/models/user/order-model";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { razor } from "@/lib/razorpay";

export const usersAuthController = new Elysia({
  prefix: "/userauth",
  detail: {
    tags: ["User - Auth"],
  },
})
  .post(
    "/login",
    async ({ body, set }) => {
      const { mobile, referCode } = body;

      try {
        let newUser = false;
        let user = await User.findOne({ mobile });

        if (!user) {
          let refCode = generateReferCode();

          newUser = true;
          user = await User.create({
            mobile,
            active: true,
            username: "",
            favorites: null,
            email: "",
            prefferedCusine: "",
            profileImage: "",
            role: "user",
            refCode,
          });

          if (referCode) {
            const refree = await User.findOne({
              refCode: referCode,
            });

            if (refree) {
              user.referedBy = refree._id;
              await user.save();
            }
          }
        }

        const token = await PasetoUtil.encodePaseto({
          mobile: user.mobile.toString(),
          id: user._id.toString(),
          role: "user",
        });

        set.cookie = {
          ecommerce_access_token: {
            value: token,
            httpOnly: true,
            secure: true,
            sameSite: "none",
            path: "/",
            maxAge: 1000 * 60 * 60 * 24,
            expires: new Date(Date.now() + 1000 * 60 * 60 * 24),
          }
        }
        return {
          message: "User processed successfully",
          data: {
            token,
            userDetails: {
              profileImage: user.profileImage,
              email: user.email,
              mobile: user.mobile,
              username: user.username,
              userId: user._id.toString(),
              refCode: user.refCode,
            },
            newUser,
          },
          status: true,
        };
      } catch (error) {
        console.error(error);
        return {
          error,
          status: false,
        };
      }
    },
    {
      body: t.Object({
        mobile: t.String({
          minLength: 10,
          maxLength: 10,
        }),
        referCode: t.Optional(
          t.String({
            default: "",
          })
        ),
      }),
      detail: {
        summary: "Login the user to get token",
        description: "Login the user to get token",
      },
    }
  )
  .get(
    "/session",
    async ({ set, cookie }) => {

     
      if ( !cookie.ecommerce_access_token?.value) {

         console.log(  "cookie here" , cookie.ecommerce_access_token?.value)
        set.status = 401;
        return {
          message: "Unauthorized",
          status: false
        }
      }
      const token = cookie?.ecommerce_access_token?.value as string ?? "";
      try {
        const payload = await PasetoUtil.decodePaseto(token);
        const user = await User.findById(payload?.payload.id).populate('address').lean()

        if (!user) {
          set.status = 404;
          return {
            message: "User not found",
            status: false,
          };
        }

        return {
          message: "Get user session successfully",
          data: user,
          status: true,
        };
      } catch (error) {
        console.error(error);
        return {
          error,
          status: false,
        };
      }
    },
    {
      detail: {
        summary: "Decrypt the token",
        description: "Decrypt the token",
      },
    }
  )
  .post(
    "/send-otp",
    async ({ body }) => {
      const { mobile } = body;

      try {
        const response = await axios.post('https://www.xopay.in/api/v2/otp/otp', {
          phone: mobile,
          company_name: "Ecommerce",
        });

        if (response.data.status) {
          const now = new Date();
          const month = now.getMonth() + 1;
          const year = now.getFullYear();

          // Find or create the OTP count document for the current month and year
          let otpCount = await OtpCountModel.findOne({ month, year });

          if (!otpCount) {
            otpCount = new OtpCountModel({
              month,
              year,
              count: 0
            });
          }

          otpCount.count += 1;

          await otpCount.save();
          return {
            message: "OTP sent successfully",
            status: true,
            otpId: response.data.id,
          };
        } else {
          return {
            message: "Failed to send OTP",
            status: false,
          };
        }
      } catch (error: any) {
        console.error(error);
        return {
          error: error.message,
          status: false,
        };
      }
    },
    {
      body: t.Object({
        mobile: t.String({ minLength: 10, maxLength: 10 }),
      }),
      detail: {
        summary: "Send OTP to the user's mobile number",
        description: "Send OTP to the user's mobile number for verification",
      },
    }
  )
  .post(
    "/verify-otp",
    async ({ body }) => {
      const { otpId, otpNo } = body;

      try {
        const response = await axios.post('https://www.xopay.in/api/v2/otp/otpverify', {
          id: otpId,
          otp_no: otpNo,
        });

        if (response.data.status) {
          return {
            message: "OTP verified successfully",
            status: true,
          };
        } else {
          return {
            message: "Failed to verify OTP",
            status: false,
          };
        }
      } catch (error: any) {
        console.error(error);
        return {
          error: error.message,
          status: false,
        };
      }
    },
    {
      body: t.Object({
        otpId: t.String(),
        otpNo: t.String({ minLength: 4, maxLength: 6 }),
      }),
      detail: {
        summary: "Verify OTP provided by the user",
        description: "Verify the OTP provided by the user for login",
      },
    }
  )
  .post("/create-payment", async ({ set, body }) => {

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      const {
        deliveryAddressId,
        totalAmount: frontendTotal,
        deliveryCharge,
        paymentMethod,
        email = "sudhan@gmail.com",
        mobile = "1234567890",
        userId,
        checkoutType,
        quickProduct
      } = body;

      if (typeof frontendTotal !== 'number' || frontendTotal <= 0) {
        await session.abortTransaction();
        set.status = 400;
        return { success: false, message: 'Invalid total amount provided' };
      }

      if (!['cod', 'prepaid'].includes(paymentMethod?.toLowerCase())) {
        await session.abortTransaction();
        set.status = 400;
        return { success: false, message: 'Invalid payment method. Must be "cod" or "prepaid"' };
      }

      // const cart = await CartModel.find({ userId })
      //   .populate("productId", "name image gst")
      //   .populate("variantId", "stock priceDetails variantName")
      //   .select("-createdAt -updatedAt")
      //   .session(session)
      //   .lean();

      // if (cart.length === 0) {
      //   await session.abortTransaction();
      //   set.status = 400;
      //   return { success: false, message: 'Cart is empty' };
      // }


      if (!mongoose.Types.ObjectId.isValid(deliveryAddressId)) {
        await session.abortTransaction();
        set.status = 400;
        return { success: false, message: 'Invalid delivery address ID' };
      }


      const deliveryAddress = await Address.findById(deliveryAddressId)
        .session(session)
        .lean();

      if (!deliveryAddress) {
        await session.abortTransaction();
        set.status = 404;
        return { success: false, message: 'Delivery address not found' };
      }

      const orderItems: Array<{
        productId: mongoose.Types.ObjectId;
        variantId: mongoose.Types.ObjectId;
        quantity: number;
        priceAtPurchase: number;
      }> = [];

      let productsTotalAmount = 0;
      let totalTax = 0;

      // Handle Quick Checkout (Single Product)
      if (checkoutType === 'quick' && quickProduct) {
        const { variantId, quantity, productId } = quickProduct;

        // Fetch product and variant details
        const product = await Product.findById(productId)
          .select('name image gst')
          .session(session)
          .lean();

        const variant = await ProductVariant.findById(variantId)
          .select('stock priceDetails variantName')
          .session(session)
          .lean();

        if (!product || !variant) {
          await session.abortTransaction();
          set.status = 404;
          return { success: false, message: 'Product or variant not found' };
        }

        // Check stock availability
        if (variant.stock < quantity) {
          await session.abortTransaction();
          set.status = 400;
          return {
            success: false,
            message: `Insufficient stock. Available: ${variant.stock}, Requested: ${quantity}`
          };
        }

        const currentPrice = variant.priceDetails?.price;
        if (!currentPrice || currentPrice <= 0) {
          await session.abortTransaction();
          set.status = 400;
          return { success: false, message: 'Invalid or missing price' };
        }

        const itemTotal = currentPrice * quantity;
        productsTotalAmount = itemTotal;

        // Calculate tax
        const gstRate = product.gst ?? 0;
        const itemTax = (itemTotal * gstRate) / 100;
        totalTax = itemTax;

        orderItems.push({
          productId: new mongoose.Types.ObjectId(productId),
          variantId: new mongoose.Types.ObjectId(variantId),
          quantity,
          priceAtPurchase: currentPrice,
        });
      }
      // Handle Cart Checkout (Multiple Products)
      else {
        const cart = await CartModel.find({ userId })
          .populate("productId", "name image gst")
          .populate("variantId", "stock priceDetails variantName")
          .select("-createdAt -updatedAt")
          .session(session)
          .lean();

        if (cart.length === 0) {
          await session.abortTransaction();
          set.status = 400;
          return { success: false, message: 'Cart is empty' };
        }

        for (const item of cart) {
          const variant = item.variantId as any;
          const product = item.productId as any;

          if (!variant || !product) {
            throw new Error(`Invalid product or variant in cart`);
          }

          // Check stock availability
          if (variant.stock < item.quantity) {
            throw new Error(
              `Insufficient stock for ${product.name} (${variant.variantName || ''}). Available: ${variant.stock}, Requested: ${item.quantity}`
            );
          }

          const currentPrice = variant.priceDetails?.price;
          if (!currentPrice || currentPrice <= 0) {
            throw new Error(`Invalid or missing price for ${product.name}`);
          }

          const itemTotal = currentPrice * item.quantity;
          productsTotalAmount += itemTotal;

          const gstRate = product.gst ?? 0;
          const itemTax = (itemTotal * gstRate) / 100;
          totalTax += itemTax;

          orderItems.push({
            productId: product._id,
            variantId: variant._id,
            quantity: item.quantity,
            priceAtPurchase: currentPrice,
          });
        }
      }
      const backendCalculatedTotal = productsTotalAmount + totalTax + deliveryCharge;

      const tolerance = 0.01;
      if (Math.abs(backendCalculatedTotal - frontendTotal) > tolerance) {
        await session.abortTransaction();
        set.status = 400;
        return {
          success: false,
          message: `Amount mismatch: Frontend sent ₹${frontendTotal}, but server calculated ₹${backendCalculatedTotal.toFixed(2)}. Breakdown: Products: ₹${productsTotalAmount.toFixed(2)}, Tax: ₹${totalTax.toFixed(2)}, Delivery: ₹${deliveryCharge.toFixed(2)}`,
        };
      }

      const finalTotalAmount = backendCalculatedTotal;

      const addressCopy = {
        receiverName: deliveryAddress.receiverName,
        reciverMobile: deliveryAddress.receiverMobile,
        addressType: deliveryAddress.addressType,
        flatorHouseno: deliveryAddress.flatorHouseno,
        area: deliveryAddress.area,
        landmark: deliveryAddress.landmark,
        pincode: deliveryAddress.pincode,
        city: deliveryAddress.city,
        state: deliveryAddress.state,
        country: deliveryAddress.country,
      };

      const orderId = generateRandomString();

      const isCOD = paymentMethod.toLowerCase() === 'cod';

      if (isCOD) {
        // For COD: Deduct stock immediately
        for (const item of orderItems) {
          const updateResult = await ProductVariant.updateOne(
            {
              _id: item.variantId,
              stock: { $gte: item.quantity }
            },
            { $inc: { stock: -item.quantity } }
          ).session(session);

          if (updateResult.modifiedCount === 0) {
            throw new Error(
              `Failed to reserve stock. Item may be out of stock.`
            );
          }
        }

        // Create order with COD
        const [newOrder]: any = await OrderModel.create(
          [
            {
              userId: new mongoose.Types.ObjectId(userId),
              orderId,
              orderItems,
              totalAmount: finalTotalAmount,
              productsTotalAmount,
              taxAmount: totalTax,
              deliveryCharge,
              orderStatus: StatusType.PENDING,
              paymentMethod: 'cod',
              paymentStatus: 'PENDING',
              deliveryAddress: new mongoose.Types.ObjectId(deliveryAddressId),
              addressCopy,
              checkoutType,
              statusTimeline: [
                {
                  status: StatusType.PENDING,
                  updatedAt: new Date(),
                  note: 'Order placed with Cash on Delivery',
                },
              ],
            },
          ],
          { session }
        );

        await PaymentModel.create(
          [
            {
              orderId: newOrder._id,
              userId: new mongoose.Types.ObjectId(userId),
              amount: finalTotalAmount,
              currencyCode: '356',
              paymentStatus: PaymentStatus.COD_PENDING,
              paymentStatusTimeline: [
                {
                  status: PaymentStatus.COD_PENDING,
                  timestamp: new Date(),
                  note: 'Payment in Cash on Delivery',
                }
              ],
              customerEmailID: email,
              customerMobileNo: mobile,
              paymentMode: "cod"
            },
          ],
          { session }
        );

        // Clear cart
        if (checkoutType !== 'quick') {
          await CartModel.deleteMany({ userId }).session(session);
        }
        // Commit transaction
        await session.commitTransaction();

        set.status = 201;
        return {
          success: true,
          message: 'Order placed successfully with COD',
          orderId: newOrder.orderId,
          paymentMethod: 'cod',
          // No payment URL for COD
        };
      }


      if (!email || !mobile) {
        await session.abortTransaction();
        set.status = 400;
        return { success: false, message: 'Email and mobile are required for online payment' };
      }

      // Create order with PENDING status (no stock deduction)
      const [newOrder]: any = await OrderModel.create(
        [
          {
            userId: new mongoose.Types.ObjectId(userId),
            orderId,
            orderItems,
            totalAmount: finalTotalAmount,
            productsTotalAmount,
            deliveryCharge,
            taxAmount: totalTax,
            orderStatus: StatusType.PENDING,
            paymentMethod: 'prepaid',
            paymentStatus: 'PENDING',
            deliveryAddress: new mongoose.Types.ObjectId(deliveryAddressId),
            addressCopy,
            checkoutType: checkoutType,
            statusTimeline: [
              {
                status: StatusType.PENDING,
                updatedAt: new Date(),
                note: 'Order created, awaiting payment',
              },
            ],
          },
        ],
        { session }
      );

      // Initiate ICICI payment
      // const paymentResult = await initiateICICIPayment({
      //   amount: finalTotalAmount, 
      //   orderId: newOrder.orderId,
      //   customerEmailID: email,
      //   customerMobileNo: mobile,
      //   returnUrl: "https://api.koffo.shop/api/user/userauth/payment-return",
      // });   
      
      

      const paymentResult: any = await razor.orders.create({
          amount: Math.round(finalTotalAmount * 100),
          currency: "INR",
        });

        console.log(paymentResult, "razorpay order create")

      await PaymentModel.create(
        [
          {
            orderId: newOrder._id,
            userId: new mongoose.Types.ObjectId(userId),
            merchantTxnNo: paymentResult.merchantTxnNo,
            tranCtx: paymentResult.tranCtx,
            amount: finalTotalAmount,
            currencyCode: '356',
            paymentStatus: PaymentStatus.INITIATED,
            paymentStatusTimeline: [
              {
                status: PaymentStatus.INITIATED,
                timestamp: new Date(),
                note: 'Payment initiated',
              }
            ],
            customerEmailID: email,
            customerMobileNo: mobile,
            returnUrl: "https://api.koffo.shop/api/user/userauth/payment-return",
            paymentUrl: paymentResult.paymentUrl,
            initiateResponse: paymentResult.rawResponse,
            attemptCount: 1,
          },
        ],
        { session }
      );

      if (checkoutType !== 'quick') {
        await CartModel.deleteMany({ userId }).session(session);
      }
      await session.commitTransaction();

      set.status = 201;
      return {
        success: true,
        message: 'Payment initiated successfully',
        paymentUrl: paymentResult.paymentUrl,
        merchantTxnNo: paymentResult.merchantTxnNo,
        orderId: newOrder.orderId,
        paymentMethod: 'prepaid',
        pg : "razor",
        pg_data : paymentResult
      };

    } catch (error: any) {
      await session.abortTransaction();
      console.error('Order creation failed:', error);

      let statusCode = 500;
      let message = error.message || 'Failed to create order';

      if (error.message?.includes('stock') || error.message?.includes('Insufficient')) {
        statusCode = 400;
      } else if (error.message?.includes('not found')) {
        statusCode = 404;
      } else if (error.message?.includes('Amount mismatch')) {
        statusCode = 400;
      } else if (error.message?.includes('ICICI PG Error')) {
        statusCode = 502;
        message = 'Payment gateway error. Please try again.';
      }

      set.status = statusCode;
      return {
        success: false,
        message,
      };
    } finally {
      session.endSession();
    }
  }, {
    body: t.Object({
      deliveryAddressId: t.String(),
      totalAmount: t.Number(),
      deliveryCharge: t.Number(),
      paymentMethod: t.String(),
      email: t.Optional(t.String()),
      mobile: t.Optional(t.String()),
      userId: t.String(),
      checkoutType: t.Optional(t.String()),
      quickProduct: t.Optional(t.Object({
        variantId: t.String(),
        quantity: t.Number(),
        productId: t.String(),
      })),
    })
  })

  // web hook
  .post("/payment-webhook", async ({ set, request, body, query, }) => {
    try {

      set.status = 200

      return {
        message: "Payment sucess"
      }

    } catch (error: any) {
      set.status = 500;
      return {
        message: "Error"
      }
    }
  })
  // .get("/payment-return", async ({ set, query }) => {
  //   try {

  //     set.status = 200

  //     return {
  //       query,
  //       message: "Payment  return url"
  //     }

  //   } catch (error: any) {
  //     set.status = 500;
  //     return {
  //       message: "Error"
  //     }
  //   }
  // })
  // This handles both GET and POST (PhiCommerce sometimes uses both)
  // .all("/payment-return", async ({ query, request, set }) => {


  //   redirect(`https://www.koffo.shop`)


  //   const params = request.method === "POST"
  //     ? Object.fromEntries(new URLSearchParams(await request.text()))
  //     : query;

  //   console.log("PhiCommerce Final Callback →", params);
  //   console.log(request.method, "request")
  //   const {
  //     merchantTxnNo,
  //     responseCode, //0000" = success
  //     respMessage,
  //     amount,
  //     txnDateTime,
  //     pgTxnId,
  //     status,             // sometimes "SUCCESS" / "FAILURE"
  //     secureHash
  //     // ← MUST verify this!
  //   } = params as any;

  //   // SECURITY: Verify secureHash exactly like you did during initiation
  //   // (Sort all received params except secureHash, concatenate values, HMAC-SHA256 with your secret key)

  //   // For quick testing, just check respCode
  //   const isSuccess = responseCode || status === "SUCCESS";
  //   console.log(isSuccess)
  //   // Update your order in DB
  //   // await db.order.updateWhere({ pgMerchantTxnNo: merchantTxnNo }, {
  //   //   paymentStatus: isSuccess ? "PAID" : "FAILED",
  //   //   pgRespCode: respCode,
  //   //   pgTxnId,
  //   //   paidAt: new Date()
  //   // });
  //   redirect(`https://www.koffo.shop?${new URLSearchParams(params).toString()}`)
  //   // Show user a nice page
  //   // if (isSuccess) {
  //   //   return `
  //   //   <html>
  //   //     <body style="font-family:Arial; text-align:center; margin-top:100px;">
  //   //       <h1 style="color:green">Payment Successful!</h1>
  //   //       <p>Order ID: ${merchantTxnNo}</p>
  //   //       <p>Amount: ₹${amount}</p>
  //   //       <p>Transaction ID: ${pgTxnId}</p>
  //   //       <br>
  //   //       <a href="https://www.koffo.shop/order/${merchantTxnNo}">View Order</a>
  //   //     </body>
  //   //   </html>
  //   // `;
  //   // } else {
  //   //   return `
  //   //   <html>
  //   //     <body style="font-family:Arial; text-align:center; margin-top:100px;">
  //   //       <h1 style="color:red">Payment Failed</h1>
  //   //       <p>${respMessage || "Transaction declined"}</p>
  //   //       <a href="https://www.koffo.shop/cart">← Back to Cart</a>
  //   //     </body>
  //   //   </html>
  //   // `;
  //   // }
  // })

  .post("/payment-return", async ({ query, request, set }) => {

    const params = request.method === "POST"
      ? Object.fromEntries(new URLSearchParams(await request.text()))
      : query;
    console.log(request.method, "request")
    console.log("PhiCommerce FULL LOAD Payment Callback →", params);

    const {
      merchantTxnNo,
      responseCode,
      respDescription,
      amount,
      paymentMode,
      paymentSubInstType,
      txnDateTime,
      pgTxnId,
      status,
      secureHash,
      bankTxnId,
      bankName,
      cardType,
    } = params as any;

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 1. Find payment record
      const payment = await PaymentModel.findOne({ merchantTxnNo })
        .session(session);

      if (!payment) {
        await session.abortTransaction();
        console.error("Payment record not found for:", merchantTxnNo);
        set.status = 404;
        return `<html><body><h1>Payment record not found</h1></body></html>`;
      }

      // 2. Verify secure hash (CRITICAL FOR SECURITY)
      const secretKey = process.env.ICICI_SECRET_KEY_UAT || "";
      const paramsToVerify = { ...params };
      delete paramsToVerify.secureHash;

      const sorted = sortObject(paramsToVerify);
      const plainText = createPlainHashText(sorted);
      const calculatedHash = generateSecureHash(plainText, secretKey);

      const isHashValid = calculatedHash === secureHash;
      console.log(isHashValid, "ssss")
      if (!isHashValid) {
        console.error("⚠️ SECURITY ALERT: Hash verification failed!", {
          received: secureHash,
          calculated: calculatedHash,
          merchantTxnNo
        });
      }

      // 3. Check payment success
      const isSuccess = responseCode === "0000" || status === "SUCCESS";

      // 4. Find the order
      const order = await OrderModel.findById(payment.orderId)
        .session(session);

      if (!order) {
        await session.abortTransaction();
        console.error("Order not found for payment:", merchantTxnNo);
        set.status = 404;
        return `<html><body><h1>Order not found</h1></body></html>`;
      }

      // 5. Update payment record
      await PaymentModel.updateOne(
        { _id: payment._id },
        {
          $set: {
            paymentStatus: isSuccess ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
            responseCode,
            respDescription,
            pgTxnId,
            txnDateTime: txnDateTime ? new Date(txnDateTime) : new Date(),
            bankTxnId,
            bankName,
            cardType,
            paymentMode: paymentMode,
            secureHashReceived: secureHash,
            isHashVerified: isHashValid,
            callbackReceivedAt: new Date(),
            callbackResponse: params,
            callbackIP: request.headers.get('x-forwarded-for') ||
              request.headers.get('x-real-ip') ||
              'unknown',
          }
        }
      ).session(session);

      if (isSuccess && isHashValid) {
        console.log(isSuccess, isHashValid, "isSuccess, isHashValid");
        // 6. DEDUCT STOCK (Only on successful payment)
        for (const item of order.orderItems) {
          const updateResult = await ProductVariant.updateOne(
            {
              _id: item.variantId,
              stock: { $gte: item.quantity }
            },
            { $inc: { stock: -item.quantity } }
          ).session(session);

          if (updateResult.modifiedCount === 0) {
            throw new Error(
              `Failed to reserve stock for variant ${item.variantId}. Stock may be insufficient.`
            );
          }
        }

        // 7. Update order status
        await OrderModel.updateOne(
          { _id: order._id },
          {
            $set: {
              paymentStatus: 'PAID',
              orderStatus: StatusType.CONFIRMED,
              paymentId: payment._id
            },
            $push: {
              statusTimeline: {
                status: StatusType.CONFIRMED,
                updatedAt: new Date(),
                note: 'Payment received successfully'
              }
            }
          }
        ).session(session);

        await session.commitTransaction();


      } else {
        // Payment failed
        await OrderModel.updateOne(
          { _id: order._id },
          {
            $set: {
              paymentStatus: 'FAILED',
              orderStatus: StatusType.CANCELLED,
            },
            $push: {
              statusTimeline: {
                status: StatusType.CANCELLED,
                updatedAt: new Date(),
                note: `Payment failed: ${respDescription || 'Transaction declined'}`
              }
            }
          }
        ).session(session);

        await session.commitTransaction();
      }

      const htmlPath = path.join(process.cwd(), 'payment-verification.html')
      console.log(htmlPath, "html path")
      let html = await readFile(htmlPath, 'utf-8')

      html = html.replace(
        '</head>',
        `<script>
      window.__PG_DATA__ = ${JSON.stringify({
          ...params,
        })};
    </script></head>`
      )

      set.status = 200
      set.headers['content-type'] = 'text/html; charset=utf-8'


      return html

    } catch (error: any) {
      await session.abortTransaction();
      console.error('Payment callback processing failed:', error);
      set.status = 500;
      return {
        message: 'Payment callback processing failed',
        status: false,
        error: error.message
      };

    } finally {
      session.endSession();
    }
  })
  .get('/payment-status', async ({ query, set }) => {
    try {
      const { merchantTxnNo } = query
      console.log(merchantTxnNo, "merchantTxnNo")
      const payment = await PaymentModel.findOne({ merchantTxnNo: merchantTxnNo })
        .populate('orderId')
        .lean()
        .exec();

      console.log(payment)

      if (!payment) {
        set.status = 404
        return {
          status: 'NOT_FOUND',
          message: 'Payment not found'
        }
      }

      const order = payment.orderId
      console.log(order, "sttus order data")
      if (
        payment.paymentStatus === 'SUCCESS' &&
        order?.paymentStatus === 'PAID'
      ) {
        return {
          ok: true,
          status: 'PAID',
          paymentStatus: 'SUCCESS',
          orderId: order.orderId,
          transactionId: payment.txnID || payment.merchantTxnNo,
          amount: payment.amount,
          currency: payment.currencyCode
        }
      }

      if (payment.paymentStatus === 'FAILED') {
        return {
          status: 'FAILED',
          paymentStatus: 'FAILED',
          orderId: order?.orderId,
          message: 'Payment failed'
        }
      }

      return {
        status: 'PENDING',
        paymentStatus: payment.paymentStatus,
        orderId: order?.orderId,
        message: 'Payment is still processing'
      }
    } catch (error: any) {
      console.error(error)
      set.status = 500
      return {
        status: 'ERROR',
        message: 'Payment status check failed',
        error: error.message
      }
    }
  })


