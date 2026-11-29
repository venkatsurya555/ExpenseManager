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
  { name: 'Entertainment', slug: 'entertainment', icon: 'film', color: '#F08C4B' },
  { name: 'Bills & Utilities', slug: 'bills-and-utilities', icon: 'receipt', color: '#0F1412' },
  { name: 'Education', slug: 'education', icon: 'graduation-cap', color: '#58A55C' },
  { name: 'Healthcare', slug: 'healthcare', icon: 'heart-pulse', color: '#D94336' },
  { name: 'Personal Expenses', slug: 'personal-expenses', icon: 'sparkles', color: '#7ED957' },
  { name: 'Other Expenses', slug: 'other-expenses', icon: 'ellipsis', color: '#6E7C74' },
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

export const SAVINGS_CATEGORIES = ['JAR_GOLD', 'GOLD', 'SILVER', 'STOCKS'] as const;
export type SavingsCategory = (typeof SAVINGS_CATEGORIES)[number];

export const SAVINGS_PROVIDERS = [
  'JAR',
  'AUGMONT_GOLD',
  'AUGMONT_SILVER',
  'ZERODHA',
  'DIGIGOLD',
] as const;
export type SavingsProvider = (typeof SAVINGS_PROVIDERS)[number];

export const SAVINGS_TRANSACTION_TYPES = ['BUY', 'SELL'] as const;
export type SavingsTransactionType = (typeof SAVINGS_TRANSACTION_TYPES)[number];

export const SAVINGS_TRANSACTION_STATUSES = [
  'PENDING',
  'PROCESSING',
  'SUCCESSFUL',
  'FAILED',
  'REVERSED',
] as const;
export type SavingsTransactionStatus =
  (typeof SAVINGS_TRANSACTION_STATUSES)[number];

export const PROVIDER_CONNECTION_STATUSES = [
  'NOT_CONFIGURED',
  'ONBOARDING_REQUIRED',
  'DISCONNECTED',
  'CONNECTED',
  'ERROR',
] as const;
export type ProviderConnectionStatus =
  (typeof PROVIDER_CONNECTION_STATUSES)[number];

export const SAVINGS_ALLOCATION_MODES = ['MANUAL', 'SMART_SUGGESTED'] as const;
export type SavingsAllocationMode = (typeof SAVINGS_ALLOCATION_MODES)[number];

export const SMART_SAVINGS_STRATEGIES = [
  'BALANCED',
  'CONSERVATIVE',
  'GROWTH',
] as const;
export type SmartSavingsStrategy = (typeof SMART_SAVINGS_STRATEGIES)[number];

export const METAL_TYPES = ['GOLD', 'SILVER'] as const;
export type MetalType = (typeof METAL_TYPES)[number];

export const GOLD_PURITIES = ['999', '916', '750', '585'] as const;
export type GoldPurity = (typeof GOLD_PURITIES)[number];

export const SILVER_PURITIES = ['999'] as const;
export type SilverPurity = (typeof SILVER_PURITIES)[number];

export const METAL_PURITIES = ['999', '916', '750', '585'] as const;
export type MetalPurity = (typeof METAL_PURITIES)[number];

export const METAL_RATE_UNITS = ['GRAM', 'KG'] as const;
export type MetalRateUnit = (typeof METAL_RATE_UNITS)[number];

export const METAL_RATE_SOURCES = [
  'IBJA',
  'AUGMONT',
  'DIGIGOLD',
  'SLN_BULLION',
  'MARKET_SPOT',
  'DEMO_SIMULATION',
] as const;
export type MetalRateSource = (typeof METAL_RATE_SOURCES)[number];

export const METAL_RATE_TYPES = ['BENCHMARK', 'BUY', 'SELL'] as const;
export type MetalRateType = (typeof METAL_RATE_TYPES)[number];

export const METAL_ANALYSIS_PERIODS = [
  'TODAY',
  '7D',
  '30D',
  '3M',
  '6M',
  '1Y',
] as const;
export type MetalAnalysisPeriod = (typeof METAL_ANALYSIS_PERIODS)[number];
