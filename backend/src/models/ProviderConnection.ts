import { SAVINGS_PROVIDERS } from '@expensemanager/shared';
import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IProviderConnectionDocument extends Document {
  userId: Types.ObjectId;
  provider: 'JAR' | 'AUGMONT_GOLD' | 'AUGMONT_SILVER' | 'ZERODHA';
  isConnected: boolean;
  accountLabel?: string;
  encryptedAccessToken?: string;
  connectedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const providerConnectionSchema = new Schema<IProviderConnectionDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    provider: {
      type: String,
      enum: SAVINGS_PROVIDERS,
      required: true,
    },
    isConnected: { type: Boolean, default: false },
    accountLabel: { type: String, trim: true },
    // Stored encrypted via AES-256-GCM; NEVER store user passwords, OTPs, or TOTP secrets
    encryptedAccessToken: { type: String },
    connectedAt: { type: Date },
  },
  { timestamps: true }
);

providerConnectionSchema.index({ userId: 1, provider: 1 }, { unique: true });

export const ProviderConnectionModel =
  mongoose.model<IProviderConnectionDocument>(
    'ProviderConnection',
    providerConnectionSchema
  );
