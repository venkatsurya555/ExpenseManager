import mongoose, { Schema, type Document } from 'mongoose';

export interface IAdminSettingsDocument extends Document {
  key: string;
  enforceStrongSessionTimeout: boolean;
  auditAllCategoryChanges: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const adminSettingsSchema = new Schema<IAdminSettingsDocument>(
  {
    key: {
      type: String,
      default: 'platform-settings',
      unique: true,
    },
    enforceStrongSessionTimeout: {
      type: Boolean,
      default: true,
    },
    auditAllCategoryChanges: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const AdminSettingsModel = mongoose.model<IAdminSettingsDocument>(
  'AdminSettings',
  adminSettingsSchema
);
