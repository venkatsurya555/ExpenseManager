export const USER_ROLES = {
  USER: 'USER',
  ADMIN: 'ADMIN',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const USER_STATUSES = {
  ACTIVE: 'ACTIVE',
  DEACTIVATED: 'DEACTIVATED',
  SUSPENDED: 'SUSPENDED',
} as const;

export type UserStatus = (typeof USER_STATUSES)[keyof typeof USER_STATUSES];

export const PAYMENT_METHODS = [
  'CASH',
  'UPI',
  'CARD',
  'BANK_TRANSFER',
  'OTHER',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const SUPPORTED_CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]['code'];

export const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Food', slug: 'food', icon: 'utensils', color: '#14452F' },
  { name: 'Travel', slug: 'travel', icon: 'car', color: '#2E7D5B' },
  { name: 'Shopping', slug: 'shopping', icon: 'shopping-bag', color: '#E94F37' },
  { name: 'Education', slug: 'education', icon: 'graduation-cap', color: '#58A55C' },
  { name: 'Entertainment', slug: 'entertainment', icon: 'film', color: '#F08C4B' },
  { name: 'Healthcare', slug: 'healthcare', icon: 'heart-pulse', color: '#D94336' },
  { name: 'Bills and Utilities', slug: 'bills-and-utilities', icon: 'receipt', color: '#0F1412' },
  { name: 'Personal Care', slug: 'personal-care', icon: 'sparkles', color: '#7ED957' },
  { name: 'Others', slug: 'others', icon: 'ellipsis', color: '#6E7C74' },
] as const;

export const BUDGET_ALERT_LEVELS = {
  WARNING_80: '80_PERCENT',
  LIMIT_100: '100_PERCENT',
  EXCEEDED: 'EXCEEDED',
} as const;

export type BudgetAlertLevel =
  (typeof BUDGET_ALERT_LEVELS)[keyof typeof BUDGET_ALERT_LEVELS];

export const FEEDBACK_TYPES = ['FEEDBACK', 'BUG', 'SUPPORT'] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];

export const FEEDBACK_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];
