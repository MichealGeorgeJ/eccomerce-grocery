import { sendNotification } from "@/lib/firebase";
import { razor } from "@/lib/razorpay";
import { Product } from "@/models/product";
import { ShipmentModel, ShipmentStatus } from "@/models/shipment-model";
import { User } from "@/models/user-model";
import { OrderModel, StatusType } from "@/models/user/order-model";
import { StoreType } from "@/types";
import axios from "axios";
import dayjs from "dayjs";
import Elysia, { t } from "elysia";
import { ObjectId } from "mongodb";
import mongoose from "mongoose";


const DELHIVERY_API_KEY = process.env.DELHIVERY_API_KEY as string;
export const adminOrderController = new Elysia({
  prefix: "/orders",
  detail: {
    tags: ["Admin - Orders"],
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
})
  .get(
    '/',
    async ({ set, store, query }) => {

      try {
        const page = parseInt(query.page || '1');
        const limit = parseInt(query.limit || '10');
        const skip = (page - 1) * limit;


        const filter: any = {};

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
            .populate("userId", "name mobile")
            .populate("shipmentId", "status")
            .select("userId totalAmount orderId   paymentMethod paymentStatus orderStatus createdAt paymentId shipmentId ")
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
        limit: t.Optional(t.String()),
        status: t.Optional(t.String()),
        search: t.Optional(t.String()),
        paymentStatus: t.Optional(t.String()),
        from: t.Optional(t.String()),
        to: t.Optional(t.String()),
      }),
    }
  )
  .get('/:id', async ({ params, set }) => {
    try {
      const order = await OrderModel.findById(params.id).populate('userId', 'name mobile').populate('orderItems.productId', 'name image').populate('orderItems.variantId', 'variantName priceDetails images').populate("shipmentId", "waybill").lean();
      set.status = 200;
      return {
        success: true,
        order,
      };
    } catch (error: any) {
      console.error('Get order failed:', error);
      set.status = 500;
      return {
        success: false,
        message: 'Failed to fetch order',
      };
    }
  })
  .post('/cancel-order', async ({ body, set, store }) => {
    const { orderId, reason } = body;
    const { id } = store as any
    console.log(store)

    const order = await OrderModel.findById(orderId);

    if (!order) {
      set.status = 404;
      return { status: false, message: "Order not found" };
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
        // Admin cannot cancel if shipment is PICKUP_SCHEDULED or beyond
        if (shipment.status === ShipmentStatus.PICKUP_SCHEDULED ||
          shipment.status === ShipmentStatus.IN_TRANSIT ||
          shipment.status === ShipmentStatus.OUT_FOR_DELIVERY) {
          set.status = 400;
          return {
            status: false,
            message: `Cannot cancel order. Shipment is already ${shipment.status}`
          };
        }

        // If shipment is only CREATED, cancel it via Delhivery API
        if (shipment.status === ShipmentStatus.CREATED) {
          const url = 'https://track.delhivery.com/api/p/edit';
          const cancelData = {
            waybill: shipment.waybill,
            cancellation: true
          };

          const headers = {
            'Authorization': `Token ${DELHIVERY_API_KEY}`,
            'Content-Type': 'application/json',
          };

          try {
            const response = await axios.post(url, cancelData, { headers });

            if (!response?.data?.success) {
              set.status = 500;
              return {
                status: false,
                message: "Failed to cancel shipment with Delhivery",
                data: response?.data
              };
            }

            // Update shipment status
            shipment.status = ShipmentStatus.CANCELLED;
            shipment.statusHistory.push({
              status: ShipmentStatus.CANCELLED,
              timestamp: new Date(),
              location: '',
              remarks: `Shipment cancelled by admin${reason ? `: ${reason}` : ''}`
            });
            await shipment.save();
          } catch (error: any) {
            set.status = 500;
            return {
              status: false,
              message: "Error cancelling shipment with Delhivery",
              error: error.message
            };
          }
        }
      }
    }

    // Update order status
    order.orderStatus = StatusType.CANCELLED;
    order.cancelledBy = id;
    order.cancelledByModel = 'Admin';
    order.statusTimeline.push({
      status: StatusType.CANCELLED,
      updatedAt: new Date(),
      remarks: `Order cancelled by admin${reason ? `: ${reason}` : ''}`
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
