import {
  DEFAULT_EXPENSE_CATEGORIES,
  USER_ROLES,
  USER_STATUSES,
  type BudgetAlertLevel,
  type BudgetDTO,
  type CategoryDTO,
  type CurrencyCode,
  type ExpenseDTO,
  type FeedbackDTO,
  type FeedbackStatus,
  type FeedbackType,
  type MetalPurity,
  type MetalRateSource,
  type MetalRateType,
  type MetalRateUnit,
  type MetalType,
  type PaymentMethod,
  type PreciousMetalRateDTO,
  type SavingsAllocationAmounts,
  type SavingsAllocationMode,
  type SavingsAllocationPlanDTO,
  type SavingsCategory,
  type SavingsProvider,
  type SavingsTransactionDTO,
  type SavingsTransactionStatus,
  type SavingsTransactionType,
  type SmartSavingsStrategy,
  type UserProfile,
  type UserStatus,
} from '@expensemanager/shared';
import crypto from 'node:crypto';

export interface NotificationRecord {
  id: string;
  recipientId: string | null; // null = global announcement
  type:
    | 'BUDGET_80'
    | 'BUDGET_100'
    | 'BUDGET_EXCEEDED'
    | 'MONTHLY_REMINDER'
    | 'ANNOUNCEMENT'
    | 'MAINTENANCE';
  title: string;
  message: string;
  dedupeKey?: string;
  readByUserIds: string[];
  createdBy?: string;
  createdAt: string;
}

export interface ActivityLogRecord {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  targetType: 'USER' | 'CATEGORY' | 'NOTIFICATION' | 'FEEDBACK' | 'SYSTEM' | 'SAVINGS';
  targetId?: string;
  details: string;
  createdAt: string;
}

export interface ProviderConnectionRecord {
  id: string;
  userId: string;
  provider: SavingsProvider;
  isConnected: boolean;
  accountLabel?: string;
  encryptedAccessToken?: string;
  connectedAt?: string;
  updatedAt: string;
}

export interface AdminSettingsRecord {
  enforceStrongSessionTimeout: boolean;
  auditAllCategoryChanges: boolean;
}

export interface ExpenseQueryOptions {
  search?: string;
  categoryId?: string;
  paymentMethod?: PaymentMethod;
  startDate?: string;
  endDate?: string;
}

export interface IDataStore {
  // Users
  findUserByFirebaseUid(uid: string): Promise<UserProfile | null>;
  findUserById(id: string): Promise<UserProfile | null>;
  findUserByEmail(email: string): Promise<UserProfile | null>;
  createUser(input: {
    firebaseUid: string;
    name: string;
    email: string;
    preferredCurrency: CurrencyCode;
    role?: UserProfile['role'];
  }): Promise<UserProfile>;
  updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<
        UserProfile,
        | 'name'
        | 'preferredCurrency'
        | 'monthlyReminderEnabled'
        | 'role'
        | 'status'
        | 'onboardingCompleted'
        | 'monthlySpendingLimit'
      >
    > & { lastLoginAt?: string }
  ): Promise<UserProfile | null>;
  listUsers(options: {
    search?: string;
    status?: UserStatus;
    skip: number;
    limit: number;
  }): Promise<{ items: UserProfile[]; total: number }>;
  countUsers(): Promise<{
    total: number;
    active: number;
    suspended: number;
    newThisMonth: number;
    completedOnboarding: number;
    pendingOnboarding: number;
  }>;
  listAllBudgets(): Promise<BudgetDTO[]>;
  countSavingsTransactions(provider?: SavingsProvider): Promise<number>;

  // Categories
  listCategoriesForUser(userId: string): Promise<CategoryDTO[]>;
  listAllDefaultCategories(): Promise<CategoryDTO[]>;
  findCategoryById(id: string): Promise<CategoryDTO | null>;
  createCategory(input: {
    name: string;
    slug: string;
    icon: string;
    color: string;
    isDefault: boolean;
    userId: string | null;
  }): Promise<CategoryDTO>;
  updateCategory(
    id: string,
    patch: Partial<Pick<CategoryDTO, 'name' | 'slug' | 'icon' | 'color' | 'isActive'>>
  ): Promise<CategoryDTO | null>;

  // Expenses
  createExpense(input: {
    userId: string;
    categoryId: string;
    amount: number;
    currency: CurrencyCode;
    description: string;
    transactionDate: string;
    paymentMethod: PaymentMethod;
    notes?: string;
  }): Promise<ExpenseDTO>;
  listUserExpenses(
    userId: string,
    filters: ExpenseQueryOptions,
    pagination: { skip: number; limit: number }
  ): Promise<{ items: ExpenseDTO[]; total: number }>;
  listAllUserExpensesInRange(
    userId: string,
    startIso?: string,
    endIso?: string
  ): Promise<ExpenseDTO[]>;
  findUserExpenseById(
    userId: string,
    expenseId: string
  ): Promise<ExpenseDTO | null>;
  updateUserExpense(
    userId: string,
    expenseId: string,
    patch: Partial<
      Pick<
        ExpenseDTO,
        | 'categoryId'
        | 'amount'
        | 'description'
        | 'transactionDate'
        | 'paymentMethod'
        | 'notes'
      >
    >
  ): Promise<ExpenseDTO | null>;
  deleteUserExpense(userId: string, expenseId: string): Promise<boolean>;
  countUserExpenses(userId: string): Promise<number>;
  getAllExpensesForAggregation(): Promise<ExpenseDTO[]>;

  // Budgets
  upsertMonthlyBudget(input: {
    userId: string;
    month: number;
    year: number;
    currency: CurrencyCode;
    totalLimit: number;
    categoryLimits: Array<{ categoryId: string; limit: number }>;
  }): Promise<BudgetDTO>;
  findUserBudgetForMonth(
    userId: string,
    month: number,
    year: number
  ): Promise<BudgetDTO | null>;
  findUserBudgetById(
    userId: string,
    budgetId: string
  ): Promise<BudgetDTO | null>;
  updateUserBudget(
    userId: string,
    budgetId: string,
    patch: Partial<
      Pick<BudgetDTO, 'totalLimit' | 'categoryLimits' | 'alertsSent'>
    >
  ): Promise<BudgetDTO | null>;
  listUserBudgets(
    userId: string,
    pagination: { skip: number; limit: number }
  ): Promise<{ items: BudgetDTO[]; total: number }>;

  // Notifications
  createNotification(
    input: Omit<NotificationRecord, 'id' | 'createdAt' | 'readByUserIds'>
  ): Promise<NotificationRecord>;
  findNotificationByDedupe(
    recipientId: string,
    dedupeKey: string
  ): Promise<NotificationRecord | null>;
  listUserNotifications(
    userId: string,
    pagination: { skip: number; limit: number }
  ): Promise<{ items: NotificationRecord[]; total: number; unreadCount: number }>;
  markNotificationRead(
    userId: string,
    notificationId: string
  ): Promise<NotificationRecord | null>;
  markAllNotificationsRead(userId: string): Promise<number>;
  listBroadcastAnnouncements(pagination: {
    skip: number;
    limit: number;
  }): Promise<{ items: NotificationRecord[]; total: number }>;

  // Feedback
  createFeedback(input: {
    userId: string;
    type: FeedbackType;
    subject: string;
    message: string;
  }): Promise<FeedbackDTO>;
  listUserFeedback(userId: string): Promise<FeedbackDTO[]>;
  listAllFeedback(options: {
    status?: FeedbackStatus;
    skip: number;
    limit: number;
  }): Promise<{ items: FeedbackDTO[]; total: number }>;
  updateFeedback(
    id: string,
    patch: { status: FeedbackStatus; adminNote?: string; resolvedBy?: string }
  ): Promise<FeedbackDTO | null>;

  // Activity Logs & Settings
  createActivityLog(
    input: Omit<ActivityLogRecord, 'id' | 'createdAt'>
  ): Promise<ActivityLogRecord>;
  listActivityLogs(options: {
    targetType?: ActivityLogRecord['targetType'];
    skip: number;
    limit: number;
  }): Promise<{ items: ActivityLogRecord[]; total: number }>;
  getAdminSettings(): Promise<AdminSettingsRecord>;
  updateAdminSettings(
    patch: Partial<AdminSettingsRecord>
  ): Promise<AdminSettingsRecord>;

  // Savings Allocations, Transactions & Provider Connections
  upsertSavingsAllocation(input: {
    userId: string;
    month: number;
    year: number;
    currency: CurrencyCode;
    monthlyIncome: number;
    monthlyBudget: number;
    totalExpenses: number;
    unspentBudget: number;
    allocations: SavingsAllocationAmounts;
    mode: SavingsAllocationMode;
    smartStrategy?: SmartSavingsStrategy;
  }): Promise<SavingsAllocationPlanDTO>;
  findSavingsAllocationForMonth(
    userId: string,
    month: number,
    year: number
  ): Promise<SavingsAllocationPlanDTO | null>;
  findSavingsTransactionByIdempotencyKey(
    userId: string,
    idempotencyKey: string
  ): Promise<SavingsTransactionDTO | null>;
  findSavingsTransactionByProviderRef(
    provider: SavingsProvider,
    providerReferenceId: string
  ): Promise<SavingsTransactionDTO | null>;
  createSavingsTransaction(input: {
    userId: string;
    provider: SavingsProvider;
    category: SavingsCategory;
    type: SavingsTransactionType;
    amount: number;
    currency: CurrencyCode;
    assetQuantity: number;
    unitLabel: 'INR' | 'GRAMS' | 'UNITS';
    pricePerUnit: number;
    idempotencyKey: string;
    status: SavingsTransactionStatus;
    providerReferenceId: string;
    consentConfirmedAt: string;
    riskAcknowledgedAt: string;
    executionChannel: 'PARTNER_API' | 'DEMO_SIMULATION';
    statusReason?: string;
  }): Promise<SavingsTransactionDTO>;
  updateSavingsTransactionStatus(
    transactionId: string,
    patch: {
      status: SavingsTransactionStatus;
      assetQuantity?: number;
      pricePerUnit?: number;
      statusReason?: string;
    }
  ): Promise<SavingsTransactionDTO | null>;
  listUserSavingsTransactions(
    userId: string
  ): Promise<SavingsTransactionDTO[]>;
  upsertProviderConnection(input: {
    userId: string;
    provider: SavingsProvider;
    isConnected: boolean;
    accountLabel?: string;
    encryptedAccessToken?: string;
  }): Promise<ProviderConnectionRecord>;
  listUserProviderConnections(
    userId: string
  ): Promise<ProviderConnectionRecord[]>;

  // Precious Metal Rates & Historical Archive
  recordMetalRateSnapshots(
    inputs: Array<{
      metalType: MetalType;
      purity: MetalPurity;
      price: number;
      currency: 'INR';
      unit: MetalRateUnit;
      source: MetalRateSource;
      rateType: MetalRateType;
      publishedAt: string;
      fetchedAt: string;
    }>
  ): Promise<PreciousMetalRateDTO[]>;
  getLatestMetalRates(filters?: {
    metalType?: MetalType;
    purity?: MetalPurity;
    source?: MetalRateSource;
    rateType?: MetalRateType;
  }): Promise<PreciousMetalRateDTO[]>;
  listMetalRateHistory(options: {
    metalType: MetalType;
    purity: MetalPurity;
    unit: MetalRateUnit;
    source?: MetalRateSource;
    rateType?: MetalRateType;
    fromDate?: string;
    toDate?: string;
  }): Promise<PreciousMetalRateDTO[]>;
}

const newId = () => crypto.randomUUID();

export class InMemoryDataStore implements IDataStore {
  private users: UserProfile[] = [];
  private categories: CategoryDTO[] = [];
  private expenses: ExpenseDTO[] = [];
  private budgets: BudgetDTO[] = [];
  private notifications: NotificationRecord[] = [];
  private feedback: FeedbackDTO[] = [];
  private activityLogs: ActivityLogRecord[] = [];
  private adminSettings: AdminSettingsRecord = {
    enforceStrongSessionTimeout: true,
    auditAllCategoryChanges: true,
  };
  private savingsAllocations: SavingsAllocationPlanDTO[] = [];
  private savingsTransactions: SavingsTransactionDTO[] = [];
  private providerConnections: ProviderConnectionRecord[] = [];
  private latestMetalRates: PreciousMetalRateDTO[] = [];
  private metalRateHistory: PreciousMetalRateDTO[] = [];

  constructor() {
    this.categories = DEFAULT_EXPENSE_CATEGORIES.map((c) => ({
      id: `cat-${c.slug}`,
      name: c.name,
      slug: c.slug,
      icon: c.icon,
      color: c.color,
      isDefault: true,
      isActive: true,
      userId: null,
    }));
  }

  async findUserByFirebaseUid(uid: string) {
    return this.users.find((u) => u.firebaseUid === uid) ?? null;
  }

  async findUserById(id: string) {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async findUserByEmail(email: string) {
    return (
      this.users.find((u) => u.email === email.toLowerCase()) ?? null
    );
  }

  async createUser(input: {
    firebaseUid: string;
    name: string;
    email: string;
    preferredCurrency: CurrencyCode;
    role?: UserProfile['role'];
  }) {
    const now = new Date().toISOString();
    const user: UserProfile = {
      id: newId(),
      firebaseUid: input.firebaseUid,
      name: input.name,
      email: input.email.toLowerCase(),
      role: input.role ?? USER_ROLES.USER,
      status: USER_STATUSES.ACTIVE,
      preferredCurrency: input.preferredCurrency,
      monthlyReminderEnabled: true,
      onboardingCompleted: false,
      createdAt: now,
      updatedAt: now,
    };
    this.users.push(user);
    return user;
  }

  async updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<
        UserProfile,
        | 'name'
        | 'preferredCurrency'
        | 'monthlyReminderEnabled'
        | 'role'
        | 'status'
        | 'onboardingCompleted'
        | 'monthlySpendingLimit'
      >
    > & { lastLoginAt?: string }
  ) {
    const idx = this.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    const { lastLoginAt: _ignored, ...safePatch } = patch;
    this.users[idx] = {
      ...this.users[idx],
      ...safePatch,
      updatedAt: new Date().toISOString(),
    };
    return this.users[idx];
  }

  async listUsers(options: {
    search?: string;
    status?: UserStatus;
    skip: number;
    limit: number;
  }) {
    const filtered = this.users.filter((u) => {
      if (options.status && u.status !== options.status) return false;
      if (options.search?.trim()) {
        const q = options.search.toLowerCase();
        if (
          !u.name.toLowerCase().includes(q) &&
          !u.email.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
    return {
      items: filtered.slice(options.skip, options.skip + options.limit),
      total: filtered.length,
    };
  }

  async countUsers() {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();
    const completedOnboarding = this.users.filter(
      (u) => u.onboardingCompleted === true
    ).length;
    return {
      total: this.users.length,
      active: this.users.filter((u) => u.status === 'ACTIVE').length,
      suspended: this.users.filter((u) => u.status === 'SUSPENDED').length,
      newThisMonth: this.users.filter((u) => {
        const d = new Date(u.createdAt);
        return d.getMonth() === m && d.getFullYear() === y;
      }).length,
      completedOnboarding,
      pendingOnboarding: Math.max(0, this.users.length - completedOnboarding),
    };
  }

  async listAllBudgets() {
    return [...this.budgets];
  }

  async countSavingsTransactions(provider?: SavingsProvider) {
    return this.savingsTransactions.filter(
      (tx) => !provider || tx.provider === provider
    ).length;
  }

  async listCategoriesForUser(userId: string) {
    return this.categories.filter(
      (c) => (c.userId === null && c.isActive) || (c.userId === userId && c.isActive)
    );
  }

  async listAllDefaultCategories() {
    return this.categories.filter((c) => c.userId === null);
  }

  async findCategoryById(id: string) {
    return this.categories.find((c) => c.id === id) ?? null;
  }

  async createCategory(input: {
    name: string;
    slug: string;
    icon: string;
    color: string;
    isDefault: boolean;
    userId: string | null;
  }) {
    const cat: CategoryDTO = {
      id: newId(),
      name: input.name,
      slug: input.slug,
      icon: input.icon,
      color: input.color,
      isDefault: input.isDefault,
      isActive: true,
      userId: input.userId,
    };
    this.categories.push(cat);
    return cat;
  }

  async updateCategory(
    id: string,
    patch: Partial<
      Pick<CategoryDTO, 'name' | 'slug' | 'icon' | 'color' | 'isActive'>
    >
  ) {
    const idx = this.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.categories[idx] = { ...this.categories[idx], ...patch };
    return this.categories[idx];
  }

  private enrichExpense(exp: ExpenseDTO): ExpenseDTO {
    const cat = this.categories.find((c) => c.id === exp.categoryId);
    return {
      ...exp,
      categoryName: cat?.name ?? 'Others',
      categoryColor: cat?.color ?? '#64748B',
    };
  }

  async createExpense(input: {
    userId: string;
    categoryId: string;
    amount: number;
    currency: CurrencyCode;
    description: string;
    transactionDate: string;
    paymentMethod: PaymentMethod;
    notes?: string;
  }) {
    const now = new Date().toISOString();
    const exp: ExpenseDTO = {
      id: newId(),
      userId: input.userId,
      categoryId: input.categoryId,
      amount: input.amount,
      currency: input.currency,
      description: input.description,
      transactionDate: new Date(input.transactionDate).toISOString(),
      paymentMethod: input.paymentMethod,
      notes: input.notes,
      createdAt: now,
      updatedAt: now,
    };
    this.expenses.push(exp);
    return this.enrichExpense(exp);
  }

  async listUserExpenses(
    userId: string,
    filters: ExpenseQueryOptions,
    pagination: { skip: number; limit: number }
  ) {
    const filtered = this.expenses
      .filter((e) => {
        if (e.userId !== userId) return false;
        if (filters.categoryId && e.categoryId !== filters.categoryId) {
          return false;
        }
        if (filters.paymentMethod && e.paymentMethod !== filters.paymentMethod) {
          return false;
        }
        if (filters.search?.trim()) {
          const q = filters.search.toLowerCase();
          if (
            !e.description.toLowerCase().includes(q) &&
            !(e.notes ?? '').toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        const iso = e.transactionDate.slice(0, 10);
        if (filters.startDate && iso < filters.startDate.slice(0, 10)) {
          return false;
        }
        if (filters.endDate && iso > filters.endDate.slice(0, 10)) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.transactionDate).getTime() -
          new Date(a.transactionDate).getTime()
      );

    return {
      items: filtered
        .slice(pagination.skip, pagination.skip + pagination.limit)
        .map((e) => this.enrichExpense(e)),
      total: filtered.length,
    };
  }

  async listAllUserExpensesInRange(
    userId: string,
    startIso?: string,
    endIso?: string
  ) {
    return this.expenses
      .filter((e) => {
        if (e.userId !== userId) return false;
        if (startIso && e.transactionDate < startIso) return false;
        if (endIso && e.transactionDate > endIso) return false;
        return true;
      })
      .map((e) => this.enrichExpense(e));
  }

  async findUserExpenseById(userId: string, expenseId: string) {
    const found = this.expenses.find(
      (e) => e.id === expenseId && e.userId === userId
    );
    return found ? this.enrichExpense(found) : null;
  }

  async updateUserExpense(
    userId: string,
    expenseId: string,
    patch: Partial<
      Pick<
        ExpenseDTO,
        | 'categoryId'
        | 'amount'
        | 'description'
        | 'transactionDate'
        | 'paymentMethod'
        | 'notes'
      >
    >
  ) {
    const idx = this.expenses.findIndex(
      (e) => e.id === expenseId && e.userId === userId
    );
    if (idx === -1) return null;
    this.expenses[idx] = {
      ...this.expenses[idx],
      ...patch,
      ...(patch.transactionDate
        ? { transactionDate: new Date(patch.transactionDate).toISOString() }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    return this.enrichExpense(this.expenses[idx]);
  }

  async deleteUserExpense(userId: string, expenseId: string) {
    const idx = this.expenses.findIndex(
      (e) => e.id === expenseId && e.userId === userId
    );
    if (idx === -1) return false;
    this.expenses.splice(idx, 1);
    return true;
  }

  async countUserExpenses(userId: string) {
    return this.expenses.filter((e) => e.userId === userId).length;
  }

  async getAllExpensesForAggregation() {
    return this.expenses.map((e) => this.enrichExpense(e));
  }

  async upsertMonthlyBudget(input: {
    userId: string;
    month: number;
    year: number;
    currency: CurrencyCode;
    totalLimit: number;
    categoryLimits: Array<{ categoryId: string; limit: number }>;
  }) {
    const now = new Date().toISOString();
    const totalAllocated =
      Math.round(
        input.categoryLimits.reduce((s, c) => s + c.limit, 0) * 100
      ) / 100;
    const unallocatedAmount =
      Math.round(Math.max(0, input.totalLimit - totalAllocated) * 100) / 100;
    const idx = this.budgets.findIndex(
      (b) =>
        b.userId === input.userId &&
        b.month === input.month &&
        b.year === input.year
    );

    if (idx !== -1) {
      this.budgets[idx] = {
        ...this.budgets[idx],
        totalLimit: input.totalLimit,
        categoryLimits: input.categoryLimits,
        totalAllocated,
        unallocatedAmount,
        currency: input.currency,
        updatedAt: now,
      };
      return this.budgets[idx];
    }

    const budget: BudgetDTO = {
      id: newId(),
      userId: input.userId,
      month: input.month,
      year: input.year,
      currency: input.currency,
      totalLimit: input.totalLimit,
      categoryLimits: input.categoryLimits,
      totalAllocated,
      unallocatedAmount,
      alertsSent: [] as BudgetAlertLevel[],
      createdAt: now,
      updatedAt: now,
    };
    this.budgets.push(budget);
    return budget;
  }

  async findUserBudgetForMonth(userId: string, month: number, year: number) {
    return (
      this.budgets.find(
        (b) => b.userId === userId && b.month === month && b.year === year
      ) ?? null
    );
  }

  async findUserBudgetById(userId: string, budgetId: string) {
    return (
      this.budgets.find((b) => b.id === budgetId && b.userId === userId) ?? null
    );
  }

  async updateUserBudget(
    userId: string,
    budgetId: string,
    patch: Partial<
      Pick<BudgetDTO, 'totalLimit' | 'categoryLimits' | 'alertsSent'>
    >
  ) {
    const idx = this.budgets.findIndex(
      (b) => b.id === budgetId && b.userId === userId
    );
    if (idx === -1) return null;
    this.budgets[idx] = {
      ...this.budgets[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    return this.budgets[idx];
  }

  async listUserBudgets(
    userId: string,
    pagination: { skip: number; limit: number }
  ) {
    const filtered = this.budgets
      .filter((b) => b.userId === userId)
      .sort((a, b) => (a.year !== b.year ? b.year - a.year : b.month - a.month));
    return {
      items: filtered.slice(pagination.skip, pagination.skip + pagination.limit),
      total: filtered.length,
    };
  }

  async createNotification(
    input: Omit<NotificationRecord, 'id' | 'createdAt' | 'readByUserIds'>
  ) {
    const record: NotificationRecord = {
      id: newId(),
      ...input,
      readByUserIds: [],
      createdAt: new Date().toISOString(),
    };
    this.notifications.unshift(record);
    return record;
  }

  async findNotificationByDedupe(recipientId: string, dedupeKey: string) {
    return (
      this.notifications.find(
        (n) => n.recipientId === recipientId && n.dedupeKey === dedupeKey
      ) ?? null
    );
  }

  async listUserNotifications(
    userId: string,
    pagination: { skip: number; limit: number }
  ) {
    const visible = this.notifications.filter(
      (n) => n.recipientId === userId || n.recipientId === null
    );
    const unreadCount = visible.filter(
      (n) => !n.readByUserIds.includes(userId)
    ).length;
    return {
      items: visible.slice(pagination.skip, pagination.skip + pagination.limit),
      total: visible.length,
      unreadCount,
    };
  }

  async markNotificationRead(userId: string, notificationId: string) {
    const notif = this.notifications.find(
      (n) =>
        n.id === notificationId &&
        (n.recipientId === userId || n.recipientId === null)
    );
    if (!notif) return null;
    if (!notif.readByUserIds.includes(userId)) {
      notif.readByUserIds.push(userId);
    }
    return notif;
  }

  async markAllNotificationsRead(userId: string) {
    let updated = 0;
    for (const notif of this.notifications) {
      if (
        (notif.recipientId === userId || notif.recipientId === null) &&
        !notif.readByUserIds.includes(userId)
      ) {
        notif.readByUserIds.push(userId);
        updated += 1;
      }
    }
    return updated;
  }

  async listBroadcastAnnouncements(pagination: {
    skip: number;
    limit: number;
  }) {
    const list = this.notifications.filter((n) => n.recipientId === null);
    return {
      items: list.slice(pagination.skip, pagination.skip + pagination.limit),
      total: list.length,
    };
  }

  async createFeedback(input: {
    userId: string;
    type: FeedbackType;
    subject: string;
    message: string;
  }) {
    const now = new Date().toISOString();
    const fb: FeedbackDTO = {
      id: newId(),
      userId: input.userId,
      type: input.type,
      subject: input.subject,
      message: input.message,
      status: 'OPEN',
      createdAt: now,
      updatedAt: now,
    };
    this.feedback.unshift(fb);
    return fb;
  }

  async listUserFeedback(userId: string) {
    return this.feedback.filter((f) => f.userId === userId);
  }

  async listAllFeedback(options: {
    status?: FeedbackStatus;
    skip: number;
    limit: number;
  }) {
    const filtered = this.feedback.filter(
      (f) => !options.status || f.status === options.status
    );
    return {
      items: filtered.slice(options.skip, options.skip + options.limit),
      total: filtered.length,
    };
  }

  async updateFeedback(
    id: string,
    patch: { status: FeedbackStatus; adminNote?: string; resolvedBy?: string }
  ) {
    const idx = this.feedback.findIndex((f) => f.id === id);
    if (idx === -1) return null;
    this.feedback[idx] = {
      ...this.feedback[idx],
      status: patch.status,
      ...(patch.adminNote !== undefined ? { adminNote: patch.adminNote } : {}),
      updatedAt: new Date().toISOString(),
    };
    return this.feedback[idx];
  }

  async createActivityLog(
    input: Omit<ActivityLogRecord, 'id' | 'createdAt'>
  ) {
    const log: ActivityLogRecord = {
      id: newId(),
      ...input,
      createdAt: new Date().toISOString(),
    };
    this.activityLogs.unshift(log);
    return log;
  }

  async listActivityLogs(options: {
    targetType?: ActivityLogRecord['targetType'];
    skip: number;
    limit: number;
  }) {
    const filtered = this.activityLogs.filter(
      (l) => !options.targetType || l.targetType === options.targetType
    );
    return {
      items: filtered.slice(options.skip, options.skip + options.limit),
      total: filtered.length,
    };
  }

  async getAdminSettings() {
    return { ...this.adminSettings };
  }

  async updateAdminSettings(patch: Partial<AdminSettingsRecord>) {
    this.adminSettings = { ...this.adminSettings, ...patch };
    return { ...this.adminSettings };
  }

  async upsertSavingsAllocation(input: {
    userId: string;
    month: number;
    year: number;
    currency: CurrencyCode;
    monthlyIncome: number;
    monthlyBudget: number;
    totalExpenses: number;
    unspentBudget: number;
    allocations: SavingsAllocationAmounts;
    mode: SavingsAllocationMode;
    smartStrategy?: SmartSavingsStrategy;
  }) {
    const now = new Date().toISOString();
    const existingIdx = this.savingsAllocations.findIndex(
      (a) =>
        a.userId === input.userId &&
        a.month === input.month &&
        a.year === input.year
    );
    const plan: SavingsAllocationPlanDTO = {
      id: existingIdx >= 0 ? this.savingsAllocations[existingIdx].id : newId(),
      userId: input.userId,
      month: input.month,
      year: input.year,
      currency: input.currency,
      monthlyIncome: input.monthlyIncome,
      monthlyBudget: input.monthlyBudget,
      totalExpenses: input.totalExpenses,
      unspentBudget: input.unspentBudget,
      allocations: { ...input.allocations },
      mode: input.mode,
      smartStrategy: input.smartStrategy,
      updatedAt: now,
    };
    if (existingIdx >= 0) {
      this.savingsAllocations[existingIdx] = plan;
    } else {
      this.savingsAllocations.unshift(plan);
    }
    return plan;
  }

  async findSavingsAllocationForMonth(
    userId: string,
    month: number,
    year: number
  ) {
    return (
      this.savingsAllocations.find(
        (a) => a.userId === userId && a.month === month && a.year === year
      ) ?? null
    );
  }

  async findSavingsTransactionByIdempotencyKey(
    userId: string,
    idempotencyKey: string
  ) {
    return (
      this.savingsTransactions.find(
        (tx) => tx.userId === userId && tx.idempotencyKey === idempotencyKey
      ) ?? null
    );
  }

  async findSavingsTransactionByProviderRef(
    provider: SavingsProvider,
    providerReferenceId: string
  ) {
    return (
      this.savingsTransactions.find(
        (tx) =>
          tx.provider === provider &&
          tx.providerReferenceId === providerReferenceId
      ) ?? null
    );
  }

  async createSavingsTransaction(input: {
    userId: string;
    provider: SavingsProvider;
    category: SavingsCategory;
    type: SavingsTransactionType;
    amount: number;
    currency: CurrencyCode;
    assetQuantity: number;
    unitLabel: 'INR' | 'GRAMS' | 'UNITS';
    pricePerUnit: number;
    idempotencyKey: string;
    status: SavingsTransactionStatus;
    providerReferenceId: string;
    consentConfirmedAt: string;
    riskAcknowledgedAt: string;
    executionChannel: 'PARTNER_API' | 'DEMO_SIMULATION';
    statusReason?: string;
  }) {
    const existing = await this.findSavingsTransactionByIdempotencyKey(
      input.userId,
      input.idempotencyKey
    );
    if (existing) return existing;

    const now = new Date().toISOString();
    const record: SavingsTransactionDTO = {
      id: newId(),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    this.savingsTransactions.unshift(record);
    return record;
  }

  async updateSavingsTransactionStatus(
    transactionId: string,
    patch: {
      status: SavingsTransactionStatus;
      assetQuantity?: number;
      pricePerUnit?: number;
      statusReason?: string;
    }
  ) {
    const idx = this.savingsTransactions.findIndex((t) => t.id === transactionId);
    if (idx === -1) return null;
    this.savingsTransactions[idx] = {
      ...this.savingsTransactions[idx],
      status: patch.status,
      ...(patch.assetQuantity !== undefined
        ? { assetQuantity: patch.assetQuantity }
        : {}),
      ...(patch.pricePerUnit !== undefined
        ? { pricePerUnit: patch.pricePerUnit }
        : {}),
      ...(patch.statusReason !== undefined
        ? { statusReason: patch.statusReason }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    return this.savingsTransactions[idx];
  }

  async listUserSavingsTransactions(userId: string) {
    return this.savingsTransactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  async upsertProviderConnection(input: {
    userId: string;
    provider: SavingsProvider;
    isConnected: boolean;
    accountLabel?: string;
    encryptedAccessToken?: string;
  }) {
    const now = new Date().toISOString();
    const idx = this.providerConnections.findIndex(
      (c) => c.userId === input.userId && c.provider === input.provider
    );
    const next: ProviderConnectionRecord = {
      id: idx >= 0 ? this.providerConnections[idx].id : newId(),
      userId: input.userId,
      provider: input.provider,
      isConnected: input.isConnected,
      accountLabel: input.accountLabel,
      encryptedAccessToken: input.encryptedAccessToken,
      connectedAt: input.isConnected ? now : undefined,
      updatedAt: now,
    };
    if (idx >= 0) {
      this.providerConnections[idx] = next;
    } else {
      this.providerConnections.push(next);
    }
    return next;
  }

  async listUserProviderConnections(userId: string) {
    return this.providerConnections.filter((c) => c.userId === userId);
  }

  async recordMetalRateSnapshots(
    inputs: Array<{
      metalType: MetalType;
      purity: MetalPurity;
      price: number;
      currency: 'INR';
      unit: MetalRateUnit;
      source: MetalRateSource;
      rateType: MetalRateType;
      publishedAt: string;
      fetchedAt: string;
    }>
  ) {
    const saved: PreciousMetalRateDTO[] = [];
    for (const item of inputs) {
      const now = new Date().toISOString();
      const latestIdx = this.latestMetalRates.findIndex(
        (r) =>
          r.metalType === item.metalType &&
          r.purity === item.purity &&
          r.unit === item.unit &&
          r.source === item.source &&
          r.rateType === item.rateType
      );
      const nextLatest: PreciousMetalRateDTO = {
        id: latestIdx >= 0 ? this.latestMetalRates[latestIdx].id : newId(),
        ...item,
        createdAt: latestIdx >= 0 ? this.latestMetalRates[latestIdx].createdAt : now,
      };
      if (latestIdx >= 0) {
        this.latestMetalRates[latestIdx] = nextLatest;
      } else {
        this.latestMetalRates.push(nextLatest);
      }

      // Append-only history with strict deduplication (do not overwrite existing history!)
      const histDup = this.metalRateHistory.some(
        (h) =>
          h.metalType === item.metalType &&
          h.purity === item.purity &&
          h.unit === item.unit &&
          h.source === item.source &&
          h.rateType === item.rateType &&
          h.publishedAt === item.publishedAt
      );
      if (!histDup) {
        this.metalRateHistory.push({
          id: newId(),
          ...item,
          createdAt: now,
        });
      }
      saved.push(nextLatest);
    }
    return saved;
  }

  async getLatestMetalRates(filters?: {
    metalType?: MetalType;
    purity?: MetalPurity;
    source?: MetalRateSource;
    rateType?: MetalRateType;
  }) {
    return this.latestMetalRates.filter((r) => {
      if (filters?.metalType && r.metalType !== filters.metalType) return false;
      if (filters?.purity && r.purity !== filters.purity) return false;
      if (filters?.source && r.source !== filters.source) return false;
      if (filters?.rateType && r.rateType !== filters.rateType) return false;
      return true;
    });
  }

  async listMetalRateHistory(options: {
    metalType: MetalType;
    purity: MetalPurity;
    unit: MetalRateUnit;
    source?: MetalRateSource;
    rateType?: MetalRateType;
    fromDate?: string;
    toDate?: string;
  }) {
    const fromMs = options.fromDate ? new Date(options.fromDate).getTime() : 0;
    const toMs = options.toDate ? new Date(options.toDate).getTime() : Infinity;
    return this.metalRateHistory
      .filter((h) => {
        if (h.metalType !== options.metalType) return false;
        if (h.purity !== options.purity) return false;
        if (h.unit !== options.unit) return false;
        if (options.source && h.source !== options.source) return false;
        if (options.rateType && h.rateType !== options.rateType) return false;
        const pubMs = new Date(h.publishedAt).getTime();
        if (pubMs < fromMs || pubMs > toMs) return false;
        return true;
      })
      .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  }
}

let activeStore: IDataStore = new InMemoryDataStore();

export function getDataStore(): IDataStore {
  return activeStore;
}

export function setDataStore(store: IDataStore) {
  activeStore = store;
}
