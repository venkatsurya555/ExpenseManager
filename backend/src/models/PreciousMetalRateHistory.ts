import {
  METAL_PURITIES,
  METAL_RATE_SOURCES,
  METAL_RATE_TYPES,
  METAL_RATE_UNITS,
  METAL_TYPES,
  type MetalRateSource,
} from '@expensemanager/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface IPreciousMetalRateHistoryDocument extends Document {
  metalType: 'GOLD' | 'SILVER';
  purity: '999' | '916' | '750' | '585';
  price: number;
  currency: 'INR';
  unit: 'GRAM' | 'KG';
  source: MetalRateSource;
  rateType: 'BENCHMARK' | 'BUY' | 'SELL';
  publishedAt: Date;
  fetchedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const preciousMetalRateHistorySchema =
  new Schema<IPreciousMetalRateHistoryDocument>(
    {
      metalType: { type: String, enum: METAL_TYPES, required: true },
      purity: { type: String, enum: METAL_PURITIES, required: true },
      price: {
        type: Number,
        required: true,
        validate: {
          validator: (v: number) => Number.isFinite(v) && v > 0,
          message: 'Historical rate must be a finite positive number',
        },
      },
      currency: { type: String, enum: ['INR'], default: 'INR', required: true },
      unit: { type: String, enum: METAL_RATE_UNITS, required: true },
      source: { type: String, enum: METAL_RATE_SOURCES, required: true },
      rateType: { type: String, enum: METAL_RATE_TYPES, required: true },
      publishedAt: { type: Date, required: true },
      fetchedAt: { type: Date, required: true },
    },
    {
      collection: 'precious_metal_rate_histories',
      timestamps: true,
    }
  );

// Append-only deduplication: prevent overwriting or inserting duplicate rate snapshots
preciousMetalRateHistorySchema.index(
  { metalType: 1, purity: 1, unit: 1, source: 1, rateType: 1, publishedAt: 1 },
  { unique: true }
);
preciousMetalRateHistorySchema.index({ metalType: 1, purity: 1, publishedAt: 1 });

export const PreciousMetalRateHistoryModel =
  mongoose.model<IPreciousMetalRateHistoryDocument>(
    'PreciousMetalRateHistory',
    preciousMetalRateHistorySchema
  );
