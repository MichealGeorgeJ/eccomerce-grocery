import { model, Schema } from "mongoose";

interface ISellerConfig {
  seller_name: string;
  seller_add: string;
  pickup_location: string;
}

const sellerConfigSchema = new Schema<ISellerConfig>(
  {
    seller_name: {
      type: String,
    },
    seller_add: {
      type: String,
    },
    pickup_location: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

export const SellerConfigModel = model<ISellerConfig>("sellerConfigs", sellerConfigSchema);
