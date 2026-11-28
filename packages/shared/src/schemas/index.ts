import { z } from 'zod';
import { FEEDBACK_TYPES, PAYMENT_METHODS } from '../constants/index.js';

const currencyAmount = z
  .number({ invalid_type_error: 'Amount must be a number' })
  .positive('Amount must be greater than 0')
  .max(100_000_000, 'Amount exceeds maximum limit')
  .refine((val) => Math.round(val * 100) === val * 100, {
    message: 'Amount can have at most 2 decimal places',
  });

export const expenseInputSchema = z.object({
  amount: currencyAmount,
  categoryId: z.string().min(1, 'Category is required'),
  description: z.string().trim().min(1, 'Description is required').max(200),
  transactionDate: z.string().min(1, 'Transaction date is required'),
  paymentMethod: z.enum(PAYMENT_METHODS),
  notes: z.string().trim().max(500).optional(),
});

export const categoryLimitSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  limit: z
    .number()
    .min(0, 'Category limit cannot be negative')
    .refine((val) => Math.round(val * 100) === val * 100, {
      message: 'Limit can have at most 2 decimal places',
    }),
});

export const budgetInputSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  totalLimit: currencyAmount,
  categoryLimits: z.array(categoryLimitSchema).optional().default([]),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  preferredCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
  monthlyReminderEnabled: z.boolean().optional(),
});

export const feedbackInputSchema = z.object({
  type: z.enum(FEEDBACK_TYPES),
  subject: z.string().trim().min(3, 'Subject is required').max(150),
  message: z.string().trim().min(10, 'Please provide at least 10 characters').max(2000),
});

export type ExpenseInput = z.infer<typeof expenseInputSchema>;
export type BudgetInput = z.infer<typeof budgetInputSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type FeedbackInput = z.infer<typeof feedbackInputSchema>;
