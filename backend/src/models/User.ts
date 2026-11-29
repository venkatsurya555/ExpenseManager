import { USER_ROLES, USER_STATUSES } from '@expensemanager/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface IUserDocument extends Document {
  firebaseUid: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  status: 'ACTIVE' | 'DEACTIVATED' | 'SUSPENDED';
  preferredCurrency: 'INR' | 'USD' | 'EUR' | 'GBP';
  monthlyReminderEnabled: boolean;
  onboardingCompleted: boolean;
  monthlySpendingLimit?: number;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUserDocument>(
  {
    firebaseUid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      enum: [USER_ROLES.USER, USER_ROLES.ADMIN],
      default: USER_ROLES.USER,
      required: true,
    },
    status: {
      type: String,
      enum: [
        USER_STATUSES.ACTIVE,
        USER_STATUSES.DEACTIVATED,
        USER_STATUSES.SUSPENDED,
      ],
      default: USER_STATUSES.ACTIVE,
      required: true,
      index: true,
    },
    preferredCurrency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP'],
      default: 'INR',
      required: true,
    },
    monthlyReminderEnabled: {
      type: Boolean,
      default: true,
    },
    onboardingCompleted: {
      type: Boolean,
      default: false,
    },
    monthlySpendingLimit: {
      type: Number,
      min: 0,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

export const UserModel = mongoose.model<IUserDocument>('User', userSchema);
