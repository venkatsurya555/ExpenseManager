import {
  SAVINGS_CATEGORIES,
  SAVINGS_PROVIDERS,
  SAVINGS_TRANSACTION_STATUSES,
  SAVINGS_TRANSACTION_TYPES,
} from '@expensemanager/shared';
import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ISavingsTransactionDocument extends Document {
  userId: Types.ObjectId;
  provider: 'JAR' | 'AUGMONT_GOLD' | 'AUGMONT_SILVER' | 'ZERODHA';
  category: 'JAR_GOLD' | 'GOLD' | 'SILVER' | 'STOCKS';
  type: 'BUY' | 'SELL';
  amount: number;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  assetQuantity: number;
  unitLabel: 'INR' | 'GRAMS' | 'UNITS';
  pricePerUnit: number;
  idempotencyKey: string;
  status: 'PENDING' | 'PROCESSING' | 'SUCCESSFUL' | 'FAILED' | 'REVERSED';
  providerReferenceId: string;
  consentConfirmedAt: Date;
  riskAcknowledgedAt: Date;
  executionChannel: 'PARTNER_API' | 'DEMO_SIMULATION';
  statusReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const savingsTransactionSchema = new Schema<ISavingsTransactionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    provider: {
      type: String,
      enum: SAVINGS_PROVIDERS,
      required: true,
    },
    category: {
      type: String,
      enum: SAVINGS_CATEGORIES,
      required: true,
    },
    type: {
      type: String,
      enum: SAVINGS_TRANSACTION_TYPES,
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
    assetQuantity: { type: Number, default: 0, min: 0 },
    unitLabel: {
      type: String,
      enum: ['INR', 'GRAMS', 'UNITS'],
      default: 'INR',
    },
    pricePerUnit: { type: Number, default: 0, min: 0 },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
      maxlength: 128,
    },
    status: {
      type: String,
      enum: SAVINGS_TRANSACTION_STATUSES,
      default: 'PENDING',
      required: true,
    },
    providerReferenceId: {
      type: String,
      required: true,
      trim: true,
    },
    consentConfirmedAt: { type: Date, required: true },
    riskAcknowledgedAt: { type: Date, required: true },
    executionChannel: {
      type: String,
      enum: ['PARTNER_API', 'DEMO_SIMULATION'],
      default: 'PARTNER_API',
    },
    statusReason: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

savingsTransactionSchema.index(
  { userId: 1, idempotencyKey: 1 },
  { unique: true }
);
savingsTransactionSchema.index({ userId: 1, createdAt: -1 });
savingsTransactionSchema.index({ provider: 1, providerReferenceId: 1 });

export const SavingsTransactionModel = mongoose.model<ISavingsTransactionDocument>(
  'SavingsTransaction',
  savingsTransactionSchema
);
