// models/coupon-usage.ts
import { Schema, model } from "mongoose";

const couponUsageSchema = new Schema({
  couponId: { type: Schema.Types.ObjectId, ref: "Coupon", required: true },
  userId: { type: String, required: true }, // or ObjectId if user model
  orderId: { type: String, required: true },
  usedAt: { type: Date, default: Date.now },
});

couponUsageSchema.index({ couponId: 1 });
couponUsageSchema.index({ userId: 1 });

export const CouponUsageModel = model("CouponUsage", couponUsageSchema);