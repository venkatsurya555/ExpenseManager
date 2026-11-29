import type {
  ApiSuccessResponse,
  BudgetDTO,
  BudgetInput,
  CategoryDTO,
  CurrencyCode,
  DigiGoldIntegrationStatusDTO,
  ExpenseDTO,
  ExpenseInput,
  FeedbackDTO,
  FeedbackInput,
  GrowwTopStocksPayloadDTO,
  LatestMetalRatesPayloadDTO,
  MetalAnalysisPeriod,
  MetalCalculatorInput,
  MetalPriceAnalysisDTO,
  MetalPurchaseCalculatorResultDTO,
  MetalPurity,
  MetalType,
  PaginationMeta,
  PaymentMethod,
  ProfileUpdateInput,
  SavingsAllocationAmounts,
  SavingsAllocationInput,
  SavingsAllocationPlanDTO,
  SavingsDashboardDTO,
  SavingsProviderStatusDTO,
  SavingsTransactionDTO,
  SavingsTransactionIntentInput,
  SmartSavingsStrategy,
  UserProfile,
} from '@expensemanager/shared';
import axios from 'axios';
import { apiClient } from './apiClient';

export interface NotificationItemDTO {
  id: string;
  type:
    | 'BUDGET_80'
    | 'BUDGET_100'
    | 'BUDGET_EXCEEDED'
    | 'MONTHLY_REMINDER'
    | 'ANNOUNCEMENT'
    | 'MAINTENANCE';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface BudgetHistoryItem extends BudgetDTO {
  spent: number;
  utilizationPercent: number;
}

export function extractApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const msg = (err.response?.data as { error?: { message?: string } } | undefined)
      ?.error?.message;
    if (msg) return msg;
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred';
}

export const authApi = {
  async registerProfile(name: string, preferredCurrency: CurrencyCode) {
    const res = await apiClient.post<ApiSuccessResponse<UserProfile>>(
      '/auth/register',
      { name, preferredCurrency }
    );
    return res.data.data;
  },
  async verifySession() {
    const res = await apiClient.post<ApiSuccessResponse<UserProfile>>(
      '/auth/verify'
    );
    return res.data.data;
  },
};

export const userApi = {
  async getProfile() {
    const res = await apiClient.get<ApiSuccessResponse<UserProfile>>('/users/me');
    return res.data.data;
  },
  async updateProfile(data: ProfileUpdateInput) {
    const res = await apiClient.patch<ApiSuccessResponse<UserProfile>>(
      '/users/me',
      data
    );
    return res.data.data;
  },
};

export const expensesApi = {
  async list(params?: {
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: string;
    paymentMethod?: PaymentMethod;
    startDate?: string;
    endDate?: string;
  }) {
    const res = await apiClient.get<ApiSuccessResponse<ExpenseDTO[]>>(
      '/expenses',
      { params }
    );
    return {
      items: res.data.data,
      meta: res.data.meta as PaginationMeta | undefined,
    };
  },
  async create(data: ExpenseInput) {
    const res = await apiClient.post<ApiSuccessResponse<ExpenseDTO>>(
      '/expenses',
      data
    );
    return res.data.data;
  },
  async update(id: string, data: Partial<ExpenseInput>) {
    const res = await apiClient.patch<ApiSuccessResponse<ExpenseDTO>>(
      `/expenses/${id}`,
      data
    );
    return res.data.data;
  },
  async remove(id: string) {
    await apiClient.delete(`/expenses/${id}`);
  },
};

export const budgetsApi = {
  async upsert(data: BudgetInput) {
    const res = await apiClient.post<ApiSuccessResponse<BudgetDTO>>(
      '/budgets',
      data
    );
    return res.data.data;
  },
  async completeOnboarding(data: BudgetInput) {
    const res = await apiClient.post<
      ApiSuccessResponse<{ budget: BudgetDTO; user: UserProfile }>
    >('/budgets/onboarding', data);
    return res.data.data;
  },
  async getCurrent(month?: number, year?: number) {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        budget: BudgetDTO | null;
        month: number;
        year: number;
        spent: number;
        remaining: number;
        utilizationPercent: number;
      }>
    >('/budgets/current', { params: { month, year } });
    return res.data.data;
  },
  async getHistory(page = 1, limit = 24) {
    const res = await apiClient.get<ApiSuccessResponse<BudgetHistoryItem[]>>(
      '/budgets/history',
      { params: { page, limit } }
    );
    return res.data.data;
  },
};

export const categoriesApi = {
  async list() {
    const res = await apiClient.get<ApiSuccessResponse<CategoryDTO[]>>(
      '/categories'
    );
    return res.data.data;
  },
  async create(data: { name: string; icon?: string; color?: string }) {
    const res = await apiClient.post<ApiSuccessResponse<CategoryDTO>>(
      '/categories',
      data
    );
    return res.data.data;
  },
  async remove(id: string) {
    await apiClient.delete(`/categories/${id}`);
  },
};

export const analyticsApi = {
  async getDashboard(month?: number, year?: number) {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        month: number;
        year: number;
        totalBudget: number;
        totalSpent: number;
        remainingBalance: number;
        utilizationPercent: number;
        transactionCount: number;
        dailySpending: Array<{ date: string; amount: number }>;
        categoryBreakdown: Array<{
          categoryId: string;
          name: string;
          color: string;
          amount: number;
        }>;
        recentTransactions: ExpenseDTO[];
      }>
    >('/analytics/dashboard', { params: { month, year } });
    return res.data.data;
  },
  async getTrends(month?: number, year?: number) {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        currentTotal: number;
        previousTotal: number;
        changePercent: number;
        weeklyBreakdown: Array<{ week: string; amount: number }>;
      }>
    >('/analytics/trends', { params: { month, year } });
    return res.data.data;
  },
  async downloadReportCsv(month: number, year: number) {
    const res = await apiClient.get<Blob>('/analytics/report', {
      params: { month, year, format: 'csv' },
      responseType: 'blob',
    });
    return res.data;
  },
};

export const notificationsApi = {
  async list(page = 1, limit = 50) {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        items: NotificationItemDTO[];
        unreadCount: number;
      }>
    >('/notifications', { params: { page, limit } });
    return res.data.data;
  },
  async markRead(id: string) {
    await apiClient.patch(`/notifications/${id}/read`);
  },
  async markAllRead() {
    await apiClient.patch('/notifications/read-all');
  },
};

export const feedbackApi = {
  async submit(data: FeedbackInput) {
    const res = await apiClient.post<ApiSuccessResponse<FeedbackDTO>>(
      '/feedback',
      data
    );
    return res.data.data;
  },
  async listMine() {
    const res = await apiClient.get<ApiSuccessResponse<FeedbackDTO[]>>(
      '/feedback/my'
    );
    return res.data.data;
  },
};

export const savingsApi = {
  async getDashboard(month?: number, year?: number) {
    const res = await apiClient.get<ApiSuccessResponse<SavingsDashboardDTO>>(
      '/savings/dashboard',
      { params: { month, year } }
    );
    return res.data.data;
  },
  async getSmartSuggestion(
    strategy: SmartSavingsStrategy,
    month?: number,
    year?: number,
    amount?: number
  ) {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        strategy: SmartSavingsStrategy;
        availableAmount: number;
        allocations: SavingsAllocationAmounts;
        requiresExplicitConfirmation: boolean;
        advisoryNotice: string;
      }>
    >('/savings/suggestions', {
      params: { strategy, month, year, amount },
    });
    return res.data.data;
  },
  async saveAllocationPlan(data: SavingsAllocationInput) {
    const res = await apiClient.put<ApiSuccessResponse<SavingsAllocationPlanDTO>>(
      '/savings/allocations',
      data
    );
    return res.data.data;
  },
  async listTransactions() {
    const res = await apiClient.get<ApiSuccessResponse<SavingsTransactionDTO[]>>(
      '/savings/transactions'
    );
    return res.data.data;
  },
  async initiateTransaction(data: SavingsTransactionIntentInput) {
    const res = await apiClient.post<ApiSuccessResponse<SavingsTransactionDTO>>(
      '/savings/transactions',
      data
    );
    return res.data.data;
  },
};

export const integrationsApi = {
  async getDigiGoldStatus() {
    const res = await apiClient.get<
      ApiSuccessResponse<DigiGoldIntegrationStatusDTO>
    >('/integrations/digigold/status');
    return res.data.data;
  },
  async getJarStatus() {
    const res = await apiClient.get<ApiSuccessResponse<SavingsProviderStatusDTO>>(
      '/integrations/jar/status'
    );
    return res.data.data;
  },
  async getAugmontStatus() {
    const res = await apiClient.get<
      ApiSuccessResponse<{
        gold: SavingsProviderStatusDTO;
        silver: SavingsProviderStatusDTO;
      }>
    >('/integrations/augmont/status');
    return res.data.data;
  },
  async getZerodhaStatus() {
    const res = await apiClient.get<ApiSuccessResponse<SavingsProviderStatusDTO>>(
      '/integrations/zerodha/status'
    );
    return res.data.data;
  },
  async startZerodhaOAuth() {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        loginUrl: string;
        state: string;
        oauthFlow: string;
      }>
    >('/integrations/zerodha/oauth/start');
    return res.data.data;
  },
  async completeZerodhaOAuth(requestToken: string) {
    const res = await apiClient.post<
      ApiSuccessResponse<{
        isConnected: boolean;
        accountLabel?: string;
        connectedAt?: string;
      }>
    >('/integrations/zerodha/oauth/callback', { requestToken });
    return res.data.data;
  },
  async disconnectZerodha() {
    const res = await apiClient.post<ApiSuccessResponse<{ isConnected: boolean }>>(
      '/integrations/zerodha/disconnect'
    );
    return res.data.data;
  },
};

export const metalRatesApi = {
  async getLatest() {
    const res = await apiClient.get<
      ApiSuccessResponse<LatestMetalRatesPayloadDTO>
    >('/savings/rates/latest');
    return res.data.data;
  },
  async getPublicLatest() {
    const res = await apiClient.get<
      ApiSuccessResponse<LatestMetalRatesPayloadDTO>
    >('/public/metal-rates/latest');
    return res.data.data;
  },
  async getAnalysis(
    metalType: MetalType,
    purity: MetalPurity,
    period: MetalAnalysisPeriod
  ) {
    const res = await apiClient.get<ApiSuccessResponse<MetalPriceAnalysisDTO>>(
      '/savings/rates/analysis',
      { params: { metalType, purity, period } }
    );
    return res.data.data;
  },
  async getPublicAnalysis(
    metalType: MetalType,
    purity: MetalPurity,
    period: MetalAnalysisPeriod
  ) {
    const res = await apiClient.get<ApiSuccessResponse<MetalPriceAnalysisDTO>>(
      '/public/metal-rates/analysis',
      { params: { metalType, purity, period } }
    );
    return res.data.data;
  },
  async calculate(input: MetalCalculatorInput) {
    const res = await apiClient.post<
      ApiSuccessResponse<MetalPurchaseCalculatorResultDTO>
    >('/savings/calculate', input);
    return res.data.data;
  },
  async calculatePublic(input: MetalCalculatorInput) {
    const res = await apiClient.post<
      ApiSuccessResponse<MetalPurchaseCalculatorResultDTO>
    >('/public/metal-rates/calculate', input);
    return res.data.data;
  },
};

export const stocksApi = {
  async getTopGroww(limit = 10, refresh = false) {
    const res = await apiClient.get<ApiSuccessResponse<GrowwTopStocksPayloadDTO>>(
      '/public/stocks/top',
      { params: { limit, ...(refresh ? { refresh: '1' } : {}) } }
    );
    return res.data.data;
  },
};
