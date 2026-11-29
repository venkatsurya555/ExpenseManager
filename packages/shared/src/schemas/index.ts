import { z } from 'zod';
import {
  FEEDBACK_TYPES,
  METAL_ANALYSIS_PERIODS,
  METAL_PURITIES,
  METAL_RATE_TYPES,
  METAL_TYPES,
  PAYMENT_METHODS,
  SAVINGS_ALLOCATION_MODES,
  SAVINGS_CATEGORIES,
  SAVINGS_PROVIDERS,
  SAVINGS_TRANSACTION_STATUSES,
  SAVINGS_TRANSACTION_TYPES,
  SMART_SAVINGS_STRATEGIES,
} from '../constants/index.js';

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

export const budgetInputSchema = z
  .object({
    month: z.number().int().min(1).max(12),
    year: z.number().int().min(2020).max(2100),
    totalLimit: currencyAmount,
    categoryLimits: z.array(categoryLimitSchema).optional().default([]),
  })
  .refine(
    (val) => {
      const sum = (val.categoryLimits ?? []).reduce((s, c) => s + c.limit, 0);
      return Math.round(sum * 100) <= Math.round(val.totalLimit * 100);
    },
    {
      message: 'Total category allocations cannot exceed your monthly spending limit',
      path: ['categoryLimits'],
    }
  );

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

const nonNegativeMoney = z
  .number({ invalid_type_error: 'Amount must be a number' })
  .min(0, 'Amount cannot be negative')
  .max(100_000_000, 'Amount exceeds maximum limit')
  .refine((val) => Math.round(val * 100) === val * 100, {
    message: 'Amount can have at most 2 decimal places',
  });

export const savingsAllocationInputSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  monthlyIncome: nonNegativeMoney.optional(),
  allocations: z.object({
    JAR_GOLD: nonNegativeMoney,
    GOLD: nonNegativeMoney,
    SILVER: nonNegativeMoney,
    STOCKS: nonNegativeMoney,
  }),
  mode: z.enum(SAVINGS_ALLOCATION_MODES).default('MANUAL'),
  smartStrategy: z.enum(SMART_SAVINGS_STRATEGIES).optional(),
});

export const savingsTransactionIntentSchema = z.object({
  provider: z.enum(SAVINGS_PROVIDERS),
  category: z.enum(SAVINGS_CATEGORIES),
  type: z.enum(SAVINGS_TRANSACTION_TYPES),
  amount: currencyAmount,
  assetQuantity: z.number().nonnegative().optional(),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, 'Idempotency key must be at least 8 characters')
    .max(128),
  explicitConsent: z.literal(true, {
    errorMap: () => ({
      message: 'Explicit user consent is required before initiating any investment',
    }),
  }),
  riskAcknowledged: z.literal(true, {
    errorMap: () => ({
      message: 'Please acknowledge the regulatory and market risk disclosure',
    }),
  }),
});

export const savingsWebhookVerificationSchema = z.object({
  providerReferenceId: z.string().trim().min(4).max(128),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  status: z.enum(SAVINGS_TRANSACTION_STATUSES),
  assetQuantity: z.number().nonnegative().optional(),
  pricePerUnit: z.number().nonnegative().optional(),
  statusReason: z.string().trim().max(300).optional(),
});

export const metalCalculatorInputSchema = z
  .object({
    amountInr: currencyAmount,
    metalType: z.enum(METAL_TYPES),
    purity: z.enum(METAL_PURITIES),
    preferredRateType: z.enum(METAL_RATE_TYPES).optional().default('BENCHMARK'),
  })
  .refine(
    (data) => !(data.metalType === 'SILVER' && data.purity !== '999'),
    {
      message: 'Silver rates support 999 purity only',
      path: ['purity'],
    }
  );

export const metalHistoryQuerySchema = z.object({
  metalType: z.enum(METAL_TYPES),
  purity: z.enum(METAL_PURITIES),
  period: z.enum(METAL_ANALYSIS_PERIODS).default('30D'),
});

export type ExpenseInput = z.infer<typeof expenseInputSchema>;
export type BudgetInput = z.infer<typeof budgetInputSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type FeedbackInput = z.infer<typeof feedbackInputSchema>;
export type SavingsAllocationInput = z.infer<typeof savingsAllocationInputSchema>;
export type SavingsTransactionIntentInput = z.infer<
  typeof savingsTransactionIntentSchema
>;
export type SavingsWebhookVerificationInput = z.infer<
  typeof savingsWebhookVerificationSchema
>;
export type MetalCalculatorInput = z.infer<typeof metalCalculatorInputSchema>;
