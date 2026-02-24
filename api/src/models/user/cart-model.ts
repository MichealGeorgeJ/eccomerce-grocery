import mongoose, { Types } from 'mongoose';

interface Cart {
  userId: Types.ObjectId;
  productId: Types.ObjectId;
  variantId: Types.ObjectId;
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
}

const cartSchema = new mongoose.Schema<Cart>({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
  productId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Product' },
  variantId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'ProductVariant' },
  quantity: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export const CartModel = mongoose.model<Cart>('Cart', cartSchema);