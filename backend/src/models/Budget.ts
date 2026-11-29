import { BUDGET_ALERT_LEVELS } from '@expensemanager/shared';
import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IBudgetDocument extends Document {
  userId: Types.ObjectId;
  month: number;
  year: number;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  totalLimit: number;
  categoryLimits: Array<{ categoryId: Types.ObjectId; limit: number }>;
  totalAllocated: number;
  unallocatedAmount: number;
  alertsSent: Array<'80_PERCENT' | '100_PERCENT' | 'EXCEEDED'>;
  createdAt: Date;
  updatedAt: Date;
}

const categoryLimitSubSchema = new Schema(
  {
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    limit: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const budgetSchema = new Schema<IBudgetDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2020,
      max: 2100,
    },
    currency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP'],
      default: 'INR',
      required: true,
    },
    totalLimit: {
      type: Number,
      required: true,
      validate: {
        validator: (v: number) => v > 0 && Math.round(v * 100) === v * 100,
        message: 'Total limit must be positive with at most 2 decimal places',
      },
    },
    categoryLimits: {
      type: [categoryLimitSubSchema],
      default: [],
    },
    totalAllocated: {
      type: Number,
      default: 0,
      min: 0,
    },
    unallocatedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    alertsSent: {
      type: [String],
      enum: [
        BUDGET_ALERT_LEVELS.WARNING_80,
        BUDGET_ALERT_LEVELS.LIMIT_100,
        BUDGET_ALERT_LEVELS.EXCEEDED,
      ],
      default: [],
    },
  },
  { timestamps: true }
);

budgetSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

export const BudgetModel = mongoose.model<IBudgetDocument>(
  'Budget',
  budgetSchema
);
