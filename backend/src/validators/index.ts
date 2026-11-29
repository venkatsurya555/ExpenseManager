import {
  FEEDBACK_STATUSES,
  PAYMENT_METHODS,
  USER_STATUSES,
  budgetInputSchema,
  categoryLimitSchema,
  expenseInputSchema,
  feedbackInputSchema,
  profileUpdateSchema,
} from '@expensemanager/shared';
import { z } from 'zod';

export {
  budgetInputSchema,
  expenseInputSchema,
  feedbackInputSchema,
  profileUpdateSchema,
};

export const registerBodySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  preferredCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP']).optional().default('INR'),
});

export const expenseUpdateSchema = expenseInputSchema.partial();

export const budgetUpdateSchema = z.object({
  totalLimit: z
    .number()
    .positive('Amount must be greater than 0')
    .max(100_000_000)
    .optional(),
  categoryLimits: z.array(categoryLimitSchema).optional(),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(60),
  icon: z.string().trim().min(1).max(40).optional().default('tag'),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code')
    .optional()
    .default('#2563EB'),
});

export const categoryUpdateSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  icon: z.string().trim().min(1).max(40).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code')
    .optional(),
  isActive: z.boolean().optional(),
});

export const expenseFilterQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(100).optional(),
  categoryId: z.string().optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const adminUserStatusSchema = z.object({
  status: z.enum([
    USER_STATUSES.ACTIVE,
    USER_STATUSES.DEACTIVATED,
    USER_STATUSES.SUSPENDED,
  ]),
  reason: z.string().trim().max(300).optional(),
});

export const adminAnnouncementSchema = z.object({
  type: z.enum(['ANNOUNCEMENT', 'MAINTENANCE']),
  title: z.string().trim().min(3).max(140),
  message: z.string().trim().min(10).max(2000),
});

export const adminFeedbackUpdateSchema = z.object({
  status: z.enum(FEEDBACK_STATUSES),
  adminNote: z.string().trim().max(1000).optional(),
});

export const adminSettingsUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  enforceStrongSessionTimeout: z.boolean().optional(),
  auditAllCategoryChanges: z.boolean().optional(),
});
