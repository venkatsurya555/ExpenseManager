import { FEEDBACK_STATUSES, FEEDBACK_TYPES } from '@expensemanager/shared';
import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IFeedbackDocument extends Document {
  userId: Types.ObjectId;
  type: (typeof FEEDBACK_TYPES)[number];
  subject: string;
  message: string;
  status: (typeof FEEDBACK_STATUSES)[number];
  adminNote?: string;
  resolvedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const feedbackSchema = new Schema<IFeedbackDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: FEEDBACK_TYPES,
      required: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: FEEDBACK_STATUSES,
      default: 'OPEN',
      index: true,
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

export const FeedbackModel = mongoose.model<IFeedbackDocument>(
  'Feedback',
  feedbackSchema
);
