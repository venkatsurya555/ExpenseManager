import {
  SAVINGS_ALLOCATION_MODES,
  SMART_SAVINGS_STRATEGIES,
} from '@expensemanager/shared';
import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ISavingsAllocationDocument extends Document {
  userId: Types.ObjectId;
  month: number;
  year: number;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  monthlyIncome: number;
  monthlyBudget: number;
  totalExpenses: number;
  unspentBudget: number;
  allocations: {
    JAR_GOLD: number;
    GOLD: number;
    SILVER: number;
    STOCKS: number;
  };
  mode: 'MANUAL' | 'SMART_SUGGESTED';
  smartStrategy?: 'BALANCED' | 'CONSERVATIVE' | 'GROWTH';
  createdAt: Date;
  updatedAt: Date;
}

const savingsAllocationSchema = new Schema<ISavingsAllocationDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2020, max: 2100 },
    currency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP'],
      default: 'INR',
      required: true,
    },
    monthlyIncome: { type: Number, default: 0, min: 0 },
    monthlyBudget: { type: Number, default: 0, min: 0 },
    totalExpenses: { type: Number, default: 0, min: 0 },
    unspentBudget: { type: Number, default: 0, min: 0 },
    allocations: {
      JAR_GOLD: { type: Number, default: 0, min: 0 },
      GOLD: { type: Number, default: 0, min: 0 },
      SILVER: { type: Number, default: 0, min: 0 },
      STOCKS: { type: Number, default: 0, min: 0 },
    },
    mode: {
      type: String,
      enum: SAVINGS_ALLOCATION_MODES,
      default: 'MANUAL',
    },
    smartStrategy: {
      type: String,
      enum: SMART_SAVINGS_STRATEGIES,
    },
  },
  { timestamps: true }
);

savingsAllocationSchema.index({ userId: 1, year: -1, month: -1 }, { unique: true });

export const SavingsAllocationModel = mongoose.model<ISavingsAllocationDocument>(
  'SavingsAllocation',
  savingsAllocationSchema
);
