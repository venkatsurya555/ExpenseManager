import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface INotificationDocument extends Document {
  recipientId: Types.ObjectId | null;
  type:
    | 'BUDGET_80'
    | 'BUDGET_100'
    | 'BUDGET_EXCEEDED'
    | 'MONTHLY_REMINDER'
    | 'ANNOUNCEMENT'
    | 'MAINTENANCE';
  title: string;
  message: string;
  dedupeKey?: string;
  readByUserIds: Types.ObjectId[];
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotificationDocument>(
  {
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: [
        'BUDGET_80',
        'BUDGET_100',
        'BUDGET_EXCEEDED',
        'MONTHLY_REMINDER',
        'ANNOUNCEMENT',
        'MAINTENANCE',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    dedupeKey: {
      type: String,
      trim: true,
    },
    readByUserIds: {
      type: [Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index(
  { recipientId: 1, dedupeKey: 1 },
  {
    unique: true,
    partialFilterExpression: { dedupeKey: { $type: 'string' } },
  }
);

export const NotificationModel = mongoose.model<INotificationDocument>(
  'Notification',
  notificationSchema
);
