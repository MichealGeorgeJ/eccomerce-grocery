import { model, Schema, Types } from "mongoose";

// Define PriceDetails interface first
interface PriceDetails {
  actualPrice: number;
  offerPercentage: number;
  strikeAmount: number;
  price: number;
}

// Product Variant Interface
interface ProductVariantInterface {
  productId: Types.ObjectId;
  color: string;
  size: string;
  bustSize?: string;
  bottomLength?: string;
  stock: number;
  weight: number;
  priceDetails: PriceDetails;
  images: string[];
  sku: string;
  isActive: boolean;
  isDeleted: boolean;
  isPrimary: boolean;
}

// Product Interface
interface ProductInterface {
  brandName: string;
  category: string;
  productCode: string;
  productName: string;
  description: string;
  pattern?: string;
  gst: number;
  sizeChartImage?: string;
  cancelOption: boolean;
  returnAndRefund: boolean;
  style: string;
  ratings: number;
  isActive: boolean;
  primaryVariant: Types.ObjectId;
  isDeleted: boolean;
  reEnabledAt: Date | null;
}

// Product Schema
const ProductSchema = new Schema<ProductInterface>(
  {
    brandName: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      required: true,
      trim: true
    },
    productCode: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    productName: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true
    },
    pattern: {
      type: String,
      trim: true
    },
    gst: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    sizeChartImage: {
      type: String
    },

    cancelOption: {
      type: Boolean,
      default: true
    },
    returnAndRefund: {
      type: Boolean,
      default: true
    },
    style: {
      type: String,
      // trim: true
    },
    ratings: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    isActive: {
      type: Boolean,
      default: true
    },
    primaryVariant: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      // required: true
    },
    isDeleted: {
      type: Boolean,
      default: false
    },
    reEnabledAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Product Variant Schema
const ProductVariantSchema = new Schema<ProductVariantInterface>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },
    color: {
      type: String, 
    },
    size: {
      type: String,
      required: true,
      trim: true
    },
    bustSize: {
      type: String,
      trim: true
    },
    bottomLength: {
      type: String,
      trim: true
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    weight: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    priceDetails: {
      actualPrice: {
        type: Number,
        required: true,
        min: 0
      },
      offerPercentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
      },
      strikeAmount: {
        type: Number,
        required: true,
        min: 0
      },
      price: {
        type: Number,
        required: true,
        min: 0
      }
    },
    images: {
      type: [String],
      default: []
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    isDeleted: {
      type: Boolean,
      default: false
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

ProductVariantSchema.index({ productId: 1,size: 1 });
// ProductVariantSchema.index({ sku: 1 });
ProductVariantSchema.index({ productId: 1, active: 1 });

// ProductSchema.index({ productCode: 1 });
ProductSchema.index({ category: 1 });
ProductSchema.index({ brandName: 1 });
ProductSchema.index({ active: 1, isDeleted: 1 });

export const Product = model<ProductInterface>("Product", ProductSchema);
export const ProductVariant = model<ProductVariantInterface>("ProductVariant", ProductVariantSchema);