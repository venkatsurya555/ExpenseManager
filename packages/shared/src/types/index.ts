import type {
  BudgetAlertLevel,
  CurrencyCode,
  FeedbackStatus,
  FeedbackType,
  PaymentMethod,
  UserRole,
  UserStatus,
} from '../constants/index.js';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface UserProfile {
  id: string;
  firebaseUid: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  preferredCurrency: CurrencyCode;
  monthlyReminderEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  isDefault: boolean;
  isActive: boolean;
  userId: string | null;
}

export interface ExpenseDTO {
  id: string;
  userId: string;
  categoryId: string;
  categoryName?: string;
  categoryColor?: string;
  amount: number;
  currency: CurrencyCode;
  description: string;
  transactionDate: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetDTO {
  id: string;
  userId: string;
  month: number;
  year: number;
  currency: CurrencyCode;
  totalLimit: number;
  categoryLimits: Array<{ categoryId: string; limit: number }>;
  alertsSent: BudgetAlertLevel[];
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackDTO {
  id: string;
  userId: string;
  type: FeedbackType;
  subject: string;
  message: string;
  status: FeedbackStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}
