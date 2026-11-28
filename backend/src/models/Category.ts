import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ICategoryDocument extends Document {
  name: string;
  slug: string;
  icon: string;
  color: string;
  isDefault: boolean;
  isActive: boolean;
  userId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategoryDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    icon: {
      type: String,
      default: 'tag',
      trim: true,
    },
    color: {
      type: String,
      default: '#2563EB',
      match: /^#[0-9A-Fa-f]{6}$/,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

categorySchema.index({ slug: 1, userId: 1 }, { unique: true });

export const CategoryModel = mongoose.model<ICategoryDocument>(
  'Category',
  categorySchema
);
