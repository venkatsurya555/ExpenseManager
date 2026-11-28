import { PAYMENT_METHODS } from '@expensemanager/shared';
import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IExpenseDocument extends Document {
  userId: Types.ObjectId;
  categoryId: Types.ObjectId;
  amount: number;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  description: string;
  transactionDate: Date;
  paymentMethod: (typeof PAYMENT_METHODS)[number];
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<IExpenseDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (v: number) => v > 0 && Math.round(v * 100) === v * 100,
        message: 'Amount must be positive with at most 2 decimal places',
      },
    },
    currency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP'],
      default: 'INR',
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    transactionDate: {
      type: Date,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

expenseSchema.index({ userId: 1, transactionDate: -1 });
expenseSchema.index({ userId: 1, categoryId: 1, transactionDate: -1 });

export const ExpenseModel = mongoose.model<IExpenseDocument>(
  'Expense',
  expenseSchema
);
