// models/brand.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IBrand extends Document {
  name: string;
  description?: string;
  logo?: string;
  active: boolean;
  isDeleted?: boolean; 
  productCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

const BrandSchema: Schema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    default: ''
  },
  logo: {
    type: String,
    default: ''
  },
  active: {
    type: Boolean,
    default: true
  },
  isDeleted: {
  type: Boolean,
  default: false,
  index: true,
},
  productCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for better query performance
BrandSchema.index({ active: 1 });
BrandSchema.index({ name: 1 });

export const Brand = mongoose.model<IBrand>('Brand', BrandSchema);