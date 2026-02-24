import { generateRandomString } from "@/lib/util";
import { Product, ProductVariant } from "@/models/product";
import { ShipmentModel } from "@/models/shipment-model";
import { Address } from "@/models/user/address-model";
import { CartModel } from "@/models/user/cart-model";
import { OrderModel, StatusType } from "@/models/user/order-model";
import Elysia, { t } from "elysia";
import mongoose from "mongoose";

export const userOrderController = new Elysia({
  prefix: "/orders",
  detail: {
    tags: ["User - Orders"],
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
})

  .post(
    '/',
    async ({ set, body, store }) => {
      const userId = (store as any)?.id;

      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        set.status = 401;
        return { success: false, message: 'Unauthorized' };
      }

      let { deliveryAddressId, totalAmount: frontendTotal, deliveryCharge, paymentMethod } = body;
      if (typeof frontendTotal !== 'number' || frontendTotal <= 0) {
        set.status = 400;
        return { success: false, message: 'Invalid total amount provided' };
      }

      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        const cart = await CartModel.find({ userId })
          .populate("productId", "name image")
          .populate("variantId", "stock priceDetails variantName")
          .select("-createdAt -updatedAt")
          .session(session)
          .lean();

        if (cart.length === 0) {
          await session.abortTransaction();
          set.status = 400;
          return { success: false, message: 'Cart is empty' };
        }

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

        let backendCalculatedTotal = 0 + deliveryCharge;
        let productsTotalAmount = 0;
        console.log(backendCalculatedTotal, 'backendCalculatedTotal');

        for (const item of cart) {
          const variant = item.variantId as any;
          const product = item.productId as any;

          if (!variant || !product) {
            throw new Error(`Invalid product or variant in cart`);
          }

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
          backendCalculatedTotal += itemTotal;

          orderItems.push({
            productId: product._id,
            variantId: variant._id,
            quantity: item.quantity,
            priceAtPurchase: currentPrice,
          });

          const updateResult = await ProductVariant.updateOne(
            {
              _id: variant._id,
              stock: { $gte: item.quantity }
            },
            { $inc: { stock: -item.quantity } }
          ).session(session);

          if (updateResult.modifiedCount === 0) {
            throw new Error(
              `Failed to reserve stock for ${product.name}. It may have been sold out.`
            );
          }
        }

        const tolerance = 0.01;
        if (Math.abs(backendCalculatedTotal - frontendTotal) > tolerance) {
          throw new Error(
            `Amount mismatch: Frontend sent ${frontendTotal}, but server calculated ${backendCalculatedTotal}. Possible tampering.`
          );
        }

        const finalTotalAmount = backendCalculatedTotal;

        const addressCopy = {
          receiverName: deliveryAddress.receiverName,
          reciverMobile: deliveryAddress.receiverMobile,
          addressType: deliveryAddress.addressType,
          flatorHouseno: deliveryAddress.flatorHouseno,
          area: deliveryAddress.area,
          landmark: deliveryAddress.landmark,
        };

        const orderId = generateRandomString()

        const [newOrder] = await OrderModel.create(
          [
            {
              userId: new mongoose.Types.ObjectId(userId),
              orderId,
              orderItems: orderItems.map((item) => ({
                productId: item.productId,
                variantId: item.variantId,
                quantity: item.quantity,
                priceAtPurchase: item.priceAtPurchase,
              })),
              totalAmount: finalTotalAmount,
              productsTotalAmount,
              deliveryCharge,
              orderStatus: StatusType.PENDING,
              paymentMethod,
              paymentStatus: "PENDING",
              deliveryAddress: new mongoose.Types.ObjectId(deliveryAddressId),
              addressCopy,
              statusTimeline: [
                {
                  status: StatusType.PENDING,
                  updatedAt: new Date(),
                  note: 'Order placed successfully',
                },
              ],
            },
          ],
          { session }
        );

        await CartModel.deleteMany({ userId }).session(session);
        await session.commitTransaction();

        set.status = 201;
        return {
          success: true,
          message: 'Order created successfully',
        };
      } catch (error: any) {
        await session.abortTransaction();
        console.error('Order creation failed:', error);

        let statusCode = 500;
        if (
          error.message?.includes('stock') ||
          error.message?.includes('Insufficient') ||
          error.message?.includes('Amount mismatch')
        ) {
          statusCode = 400;
        } else if (error.message?.includes('not found')) {
          statusCode = 404;
        }

        set.status = statusCode;
        return {
          success: false,
          message: error.message || 'Failed to create order',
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
    })
  }
  )
  .post(
    '/quick-buy',
    async ({ set, body, store }) => {
      const userId = (store as any)?.id

      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        set.status = 401
        return { success: false, message: 'Unauthorized' }
      }

      const {
        productId,
        variantId,
        quantity,
        deliveryAddressId,
        totalAmount: frontendTotal,
      } = body

      if (!productId || !variantId || !deliveryAddressId) {
        set.status = 400
        return { success: false, message: 'Missing required fields' }
      }

      if (!mongoose.Types.ObjectId.isValid(productId) || !mongoose.Types.ObjectId.isValid(variantId)) {
        set.status = 400
        return { success: false, message: 'Invalid product or variant ID' }
      }

      if (typeof frontendTotal !== 'number' || frontendTotal <= 0) {
        set.status = 400
        return { success: false, message: 'Invalid total amount' }
      }

      if (!mongoose.Types.ObjectId.isValid(deliveryAddressId)) {
        set.status = 400
        return { success: false, message: 'Invalid delivery address ID' }
      }

      const session = await mongoose.startSession()
      session.startTransaction()

      try {
        const product = await Product.findById(productId)
          .lean()
          .session(session)

        if (!product) {
          throw new Error('Product not found')
        }

        const variant = await ProductVariant.findById(variantId)
          .lean()
          .session(session)

        if (!variant) {
          throw new Error('Variant not found')
        }

        if (!variant.priceDetails?.price || variant.priceDetails.price <= 0) {
          throw new Error('Product price is missing or invalid')
        }

        if (variant.stock < quantity) {
          throw new Error(
            `Insufficient stock. Only ${variant.stock} left for this variant.`
          )
        }

        const backendTotal = variant.priceDetails.price * quantity

        const tolerance = 1
        if (Math.abs(backendTotal - frontendTotal) > tolerance) {
          throw new Error(
            `Price mismatch detected. Expected ₹${backendTotal}, got ₹${frontendTotal}`
          )
        }

        const address = await Address.findById(deliveryAddressId)
          .lean()
          .session(session)

        if (!address) {
          throw new Error('Delivery address not found')
        }

        const stockUpdate = await ProductVariant.updateOne(
          {
            _id: variantId,
            stock: { $gte: quantity },
          },
          { $inc: { stock: -quantity } },
          { session }
        )

        if (stockUpdate.modifiedCount === 0) {
          throw new Error('Failed to reserve stock. Item may have just sold out.')
        }

        const orderId = generateRandomString()

        const addressCopy = {
          receiverName: address.receiverName,
          receiverMobile: address.receiverMobile,
          addressType: address.addressType,
          flatorHouseno: address.flatorHouseno,
          area: address.area,
          landmark: address.landmark || undefined,
        }

        const newOrder = await OrderModel.create(
          [
            {
              userId: new mongoose.Types.ObjectId(userId),
              orderId,
              orderItems: [
                {
                  productId: new mongoose.Types.ObjectId(productId),
                  variantId: new mongoose.Types.ObjectId(variantId),
                  quantity,
                  priceAtPurchase: variant.priceDetails.price,
                },
              ],
              totalAmount: backendTotal,
              orderStatus: StatusType.PENDING,
              paymentMethod: 'COD',
              paymentStatus: 'PENDING',
              deliveryAddress: new mongoose.Types.ObjectId(deliveryAddressId),
              addressCopy,
              statusTimeline: [
                {
                  status: StatusType.PENDING,
                  updatedAt: new Date(),
                  note: 'Quick Buy order placed',
                },
              ],
            },
          ],
          { session }
        )



        await session.commitTransaction()

        set.status = 201
        return {
          success: true,
          message: 'Quick Buy order placed successfully!',
          data: { orderId },
        }
      } catch (error: any) {
        await session.abortTransaction()

        console.error('Quick Buy failed:', error)

        let statusCode = 500
        if (error.message.includes('stock') ||
          error.message.includes('not found') ||
          error.message.includes('Invalid') ||
          error.message.includes('Price mismatch') ||
          error.message.includes('stock')) {
          statusCode = 400
        }

        set.status = statusCode
        return {
          success: false,
          message: error.message || 'Failed to place quick buy order',
        }
      } finally {
        session.endSession()
      }
    },
    {
      body: t.Object({
        productId: t.String(),
        variantId: t.String(),
        quantity: t.Number(),
        totalAmount: t.Number(),
        deliveryAddressId: t.String()
      }),
      detail: {
        summary: "Quick Buy Order",
        description: "Quick Buy Order"
      }
    }
  )
  .get(
    '/',
    async ({ set, store, query }) => {

      const {userId} = query

      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        set.status = 401;
        return {
          success: false,
          message: 'Unauthorized'
        };
      }

      try {
        const page = parseInt(query.page || '1');
        const limit = parseInt(query.limit || '10');
        const skip = (page - 1) * limit;


        const filter: any = { userId };

        if (query.status) {
          filter.orderStatus = query.status;
        }

        if (query.search) {
          filter.orderId = { $regex: query.search, $options: 'i' };
        }

        if (query.paymentStatus) {
          filter.paymentStatus = query.paymentStatus;
        }

        if (query.from || query.to) {
          filter.createdAt = {};

          if (query.from) {
            filter.createdAt.$gte = new Date(query.from);
          }
          if (query.to) {
            const endDate = new Date(query.to);
            endDate.setHours(23, 59, 59, 999);
            filter.createdAt.$lte = endDate;
          }
        }

        const [orders, total] = await Promise.all([
          OrderModel.find(filter)
            .populate('orderItems.productId', 'name image')
            .populate('orderItems.variantId', 'variantName priceDetails images')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          OrderModel.countDocuments(filter),
        ]);

        set.status = 200;
        return {
          success: true,
          orders,
          total,
        };

      } catch (error: any) {
        console.error('Get orders failed:', error);
        set.status = 500;
        return {
          success: false,
          message: 'Failed to fetch orders',
        };
      }
    },
    {
      query: t.Object({
        page: t.Optional(t.String()),
        userId: t.Optional(t.String()),
        limit: t.Optional(t.String()),
        status: t.Optional(t.String()),
        search: t.Optional(t.String()),
        paymentStatus: t.Optional(t.String()),
        from: t.Optional(t.String()),
        to: t.Optional(t.String()),
      }),
    }
  )
  .get("/:id", async ({ set, params }) => {
    try {

      const { id } = params

      const order = await OrderModel.findById(id).populate('orderItems.productId', 'productName').populate('orderItems.variantId', 'variantName priceDetails images').lean();
      set.status = 200;
      return {
        success: true,
        order,
      };


    } catch (error: any) {
      console.log(error)
      set.status = 500
      return {
        message: error
      }
    }
  })
  .post('/cancel-order', async ({ body, set, store }) => {
    const { orderId, reason } = body;
    const { id } = store as any
    const order = await OrderModel.findById(orderId);

    if (!order) {
      set.status = 404;
      return { status: false, message: "Order not found" };
    }

    // Verify order belongs to user
    if (order.userId.toString() !== id) {
      set.status = 403;
      return { status: false, message: "Unauthorized to cancel this order" };
    }

    // Check if order is already cancelled or delivered
    if (order.orderStatus === StatusType.CANCELLED) {
      set.status = 400;
      return { status: false, message: "Order is already cancelled" };
    }

    if (order.orderStatus === StatusType.DELIVERED) {
      set.status = 400;
      return { status: false, message: "Delivered orders cannot be cancelled" };
    }

    // Check if shipment exists
    if (order.shipmentId) {
      const shipment = await ShipmentModel.findById(order.shipmentId);

      if (shipment) {
        // User cannot cancel after shipment is CREATED
        set.status = 400;
        return {
          status: false,
          message: "Cannot cancel order. Shipment has already been created. Please contact support."
        };
      }
    }

    // Update order status
    order.orderStatus = StatusType.CANCELLED;
    order.cancelledBy = id
    order.cancelledByModel = 'User';
    order.statusTimeline.push({
      status: StatusType.CANCELLED,
      updatedAt: new Date(),
      remarks: `Order cancelled by user${reason ? `: ${reason}` : ''}`
    });
    await order.save();

    return {
      status: true,
      message: "Order cancelled successfully",
      data: order
    };
  }, {
    body: t.Object({
      orderId: t.String(),
      reason: t.Optional(t.String()),
    }),
  })
