// models/product-category.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IProductCategory extends Document {
  name: string;
  slug: string;
  description?: string;
  order: number;
  active: boolean;
  isDeleted: boolean;
  image: string;
  attributes: {
    gender: 'WOMEN' | 'MEN' | 'KIDS' | 'LUXE' | 'Find Store';
    ageGroup: 'ADULT' | 'TEEN' | 'CHILD' | 'INFANT';
    season: Array<'SPRING' | 'SUMMER' | 'FALL' | 'WINTER' | 'ALL-SEASON'>;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ProductCategorySchema: Schema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  order: {
    type: Number,
    default: 0
  },
  active: {
    type: Boolean,
    default: true
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  image: {
    type: String,
    default: ''
  },
  attributes: {
    gender: {
      type: String,
      enum: ['WOMEN', 'MEN', 'KIDS', 'LUXE', 'Find Store'],
      default: 'WOMEN'
    },
    ageGroup: {
      type: String,
      enum: ['ADULT', 'TEEN', 'CHILD', 'INFANT'],
      default: 'adult'
    },
    season: [{
      type: String,
      enum: ['SPRING', 'SUMMER', 'FALL', 'WINTER', 'ALL-SEASON'],
    }]
  }
}, {
  timestamps: true
});

// Index for better query performance
ProductCategorySchema.index({ slug: 1, isDeleted: 1 });
ProductCategorySchema.index({ isDeleted: 1, active: 1 });
ProductCategorySchema.index({ order: 1 });

export const ProductCategory = mongoose.model<IProductCategory>('ProductCategory', ProductCategorySchema);