import { model, Schema, Types } from "mongoose";

interface WishlistItem {
  user: Types.ObjectId;
  product: Types.ObjectId;
  isDeleted: boolean;
  isActive: boolean;
}

const WishlistSchema = new Schema<WishlistItem>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

WishlistSchema.index({ user: 1, product: 1 }, { unique: true });

export const Wishlist = model<WishlistItem>("Wishlist", WishlistSchema);
