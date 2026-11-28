import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IActivityLogDocument extends Document {
  adminId: Types.ObjectId;
  adminName: string;
  action: string;
  targetType: 'USER' | 'CATEGORY' | 'NOTIFICATION' | 'FEEDBACK' | 'SYSTEM' | 'SAVINGS';
  targetId?: string;
  details: string;
  createdAt: Date;
  updatedAt: Date;
}

const activityLogSchema = new Schema<IActivityLogDocument>(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    adminName: {
      type: String,
      required: true,
      trim: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    targetType: {
      type: String,
      enum: ['USER', 'CATEGORY', 'NOTIFICATION', 'FEEDBACK', 'SYSTEM', 'SAVINGS'],
      required: true,
    },
    targetId: {
      type: String,
    },
    details: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ adminId: 1, createdAt: -1 });

export const ActivityLogModel = mongoose.model<IActivityLogDocument>(
  'ActivityLog',
  activityLogSchema
);
