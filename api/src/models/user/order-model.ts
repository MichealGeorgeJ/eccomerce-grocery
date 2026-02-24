import mongoose from 'mongoose'

export enum StatusType {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

interface Order {
  userId: mongoose.Schema.Types.ObjectId;
  shipmentId: mongoose.Schema.Types.ObjectId | null
  orderId: string;
  orderItems: Array<{
    productId: mongoose.Schema.Types.ObjectId;
    quantity: number;
    variantId: mongoose.Schema.Types.ObjectId;
  }>;
  orderStatus: string;
  statusTimeline: { status: StatusType; updatedAt: Date, remarks: string }[];
  totalAmount: number;
  discountAmount: number;
  deliveryCharge: number;
  productsTotalAmount: number;
  checkoutType: 'cart' | 'quick'
  taxAmount: number;
  paymentId: mongoose.Schema.Types.ObjectId;
  paymentMethod: "cod" | "prepaid";
  paymentStatus: "PAID" | "FAILED" | "PENDING"
  deliveryAddress: mongoose.Schema.Types.ObjectId;
  addressCopy: any
  estimatedDeliveryTime: Date;
  cancelledBy: mongoose.Schema.Types.ObjectId
  cancelledByModel: 'Admin' | 'User'
}

export const OrderSchema = new mongoose.Schema<Order>({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
  orderId: {
    type: String,
  },
  orderItems: [
    {
      productId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Product' },
      quantity: { type: Number, required: true },
      variantId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'ProductVariant' },
      priceAtPurchase: { type: Number, required: true },
    },
  ],
  orderStatus: { type: String, required: true },
  totalAmount: { type: Number, required: true },
  productsTotalAmount: { type: Number },
  deliveryCharge: { type: Number, default: 0 },
  taxAmount: { type: Number, default: 0 },
  discountAmount: { type: Number, default: 0 },
  shipmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shipment',
    default: null
  },
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  paymentMethod: { type: String, required: true, enum: ['cod', 'prepaid'], },
  paymentStatus: { type: String, enum: ['PAID', 'FAILED', 'PENDING'], uppercase: true },
  deliveryAddress: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Address' },
  estimatedDeliveryTime: { type: Date, },
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'cancelledByModel'
  },
  cancelledByModel: {
    type: String,
    enum: ['Admin', 'User']
  },
  addressCopy: {
    type: Object,
    required: true
  },
  checkoutType: {
    type: String,
    enum: ['cart', 'quick'],
    default: 'cart'
  },
  statusTimeline: [
    {
      status: {
        type: String,
        enum: Object.values(StatusType),
        required: true,
      },
      updatedAt: {
        type: Date,
        default: Date.now,
      },
      remarks: {
        type: String
      }
    },
  ],
}, {
  timestamps: true
});

OrderSchema.index({ userId: 1 });
OrderSchema.index({ orderId: 1 }, { unique: true });
OrderSchema.index({ orderStatus: 1 });
OrderSchema.index({ createdAt: 1 });

export const OrderModel = mongoose.model<Order>('Order', OrderSchema);