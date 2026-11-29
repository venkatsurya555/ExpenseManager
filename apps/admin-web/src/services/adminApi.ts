import type {
  ApiSuccessResponse,
  CategoryDTO,
  CurrencyCode,
  FeedbackDTO,
  FeedbackStatus,
  UserProfile,
  UserStatus,
} from '@expensemanager/shared';
import axios from 'axios';
import { adminApiClient } from './apiClient';

export interface AdminOverviewPayload {
  users: {
    total: number;
    active: number;
    suspended: number;
    newThisMonth: number;
    completedOnboarding?: number;
    pendingOnboarding?: number;
  };
  totalTransactions: number;
  volumeByCurrency: Array<{ currency: CurrencyCode; totalAmount: number }>;
  categoryBreakdown?: Array<{
    name: string;
    count: number;
    totalAmount: number;
  }>;
  budgetUsageStats?: {
    totalBudgetsConfigured: number;
    totalLimitConfigured: number;
    totalAllocatedAcrossCategories: number;
    averageUtilizationPercent: number;
  };
  digigoldIntegration?: {
    status: 'ACTIVE' | 'ONBOARDING_REQUIRED';
    configured: boolean;
    lastUpdatedAt: string | null;
  };
  goldSilverTransactionsCount?: {
    digigold: number;
    totalGoldSilver: number;
  };
  failedIntegrationRequests?: Array<{
    id: string;
    adminId: string;
    adminName: string;
    action: string;
    targetType:
      | 'USER'
      | 'CATEGORY'
      | 'NOTIFICATION'
      | 'FEEDBACK'
      | 'SYSTEM'
      | 'SAVINGS';
    details: string;
    createdAt: string;
  }>;
  userGrowth: Array<{ month: string; users: number; active: number }>;
  dailyTransactions: Array<{ day: string; transactions: number }>;
  recentRegistrations: UserProfile[];
  recentActivities: Array<{
    id: string;
    adminId: string;
    adminName: string;
    action: string;
    targetType:
      | 'USER'
      | 'CATEGORY'
      | 'NOTIFICATION'
      | 'FEEDBACK'
      | 'SYSTEM'
      | 'SAVINGS';
    details: string;
    createdAt: string;
  }>;
}

export interface AdminUserRecord extends UserProfile {
  transactionCount: number;
}

export interface AdminAnalyticsPayload {
  totalTransactions: number;
  volumeByCurrency: Array<{ currency: CurrencyCode; totalAmount: number }>;
  categoryDistribution: Array<{
    name: string;
    count: number;
    totalAmount: number;
  }>;
  monthlyTrends: Array<{ month: string; volume: number; count: number }>;
}

export interface AdminAnnouncementRecord {
  id: string;
  type: 'ANNOUNCEMENT' | 'MAINTENANCE';
  title: string;
  message: string;
  createdBy?: string;
  createdAt: string;
}

export function extractAdminApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { error?: { message?: string } } | undefined)
      ?.error?.message;
    if (msg) return msg;
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred';
}

export const adminAuthApi = {
  async verifyAdminSession() {
    const res = await adminApiClient.post<ApiSuccessResponse<UserProfile>>(
      '/auth/verify'
    );
    return res.data.data;
  },
};

export const adminApi = {
  async getOverview() {
    const res = await adminApiClient.get<
      ApiSuccessResponse<AdminOverviewPayload>
    >('/admin/overview');
    return res.data.data;
  },
  async listUsers(params?: { search?: string; status?: UserStatus }) {
    const res = await adminApiClient.get<ApiSuccessResponse<AdminUserRecord[]>>(
      '/admin/users',
      { params: { limit: 100, ...params } }
    );
    return res.data.data;
  },
  async updateUserStatus(userId: string, status: UserStatus, reason?: string) {
    const res = await adminApiClient.patch<ApiSuccessResponse<UserProfile>>(
      `/admin/users/${userId}/status`,
      { status, reason }
    );
    return res.data.data;
  },
  async getAnalytics(currency?: CurrencyCode) {
    const res = await adminApiClient.get<
      ApiSuccessResponse<AdminAnalyticsPayload>
    >('/admin/analytics', { params: currency ? { currency } : undefined });
    return res.data.data;
  },
  async listCategories() {
    const res = await adminApiClient.get<ApiSuccessResponse<CategoryDTO[]>>(
      '/admin/categories'
    );
    return res.data.data;
  },
  async createCategory(payload: { name: string; color: string; icon: string }) {
    const res = await adminApiClient.post<ApiSuccessResponse<CategoryDTO>>(
      '/admin/categories',
      payload
    );
    return res.data.data;
  },
  async updateCategory(
    id: string,
    payload: Partial<{
      name: string;
      color: string;
      icon: string;
      isActive: boolean;
    }>
  ) {
    const res = await adminApiClient.patch<ApiSuccessResponse<CategoryDTO>>(
      `/admin/categories/${id}`,
      payload
    );
    return res.data.data;
  },
  async listAnnouncements() {
    const res = await adminApiClient.get<
      ApiSuccessResponse<AdminAnnouncementRecord[]>
    >('/admin/notifications', { params: { limit: 50 } });
    return res.data.data;
  },
  async publishAnnouncement(payload: {
    type: 'ANNOUNCEMENT' | 'MAINTENANCE';
    title: string;
    message: string;
  }) {
    const res = await adminApiClient.post<
      ApiSuccessResponse<AdminAnnouncementRecord>
    >('/admin/notifications', payload);
    return res.data.data;
  },
  async listFeedback() {
    const res = await adminApiClient.get<
      ApiSuccessResponse<
        Array<FeedbackDTO & { userName?: string; userEmail?: string }>
      >
    >('/admin/feedback', { params: { limit: 50 } });
    return res.data.data;
  },
  async updateFeedback(
    id: string,
    payload: { status: FeedbackStatus; adminNote?: string }
  ) {
    const res = await adminApiClient.patch<ApiSuccessResponse<FeedbackDTO>>(
      `/admin/feedback/${id}`,
      payload
    );
    return res.data.data;
  },
  async listActivityLogs() {
    const res = await adminApiClient.get<
      ApiSuccessResponse<AdminOverviewPayload['recentActivities']>
    >('/admin/activity-logs', { params: { limit: 100 } });
    return res.data.data;
  },
  async getSettings() {
    const res = await adminApiClient.get<
      ApiSuccessResponse<{
        admin: UserProfile;
        securitySettings: {
          enforceStrongSessionTimeout: boolean;
          auditAllCategoryChanges: boolean;
        };
      }>
    >('/admin/settings');
    return res.data.data;
  },
  async updateSettings(payload: {
    name?: string;
    enforceStrongSessionTimeout?: boolean;
    auditAllCategoryChanges?: boolean;
  }) {
    const res = await adminApiClient.patch<
      ApiSuccessResponse<{
        admin: UserProfile;
        securitySettings: {
          enforceStrongSessionTimeout: boolean;
          auditAllCategoryChanges: boolean;
        };
      }>
    >('/admin/settings', payload);
    return res.data.data;
  },
};
