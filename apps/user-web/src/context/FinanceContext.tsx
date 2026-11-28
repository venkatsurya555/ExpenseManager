import {
  BUDGET_ALERT_LEVELS,
  type BudgetAlertLevel,
  type BudgetDTO,
  type BudgetInput,
  type CategoryDTO,
  type ExpenseDTO,
  type ExpenseInput,
  type FeedbackDTO,
  type FeedbackInput,
} from '@expensemanager/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEMO_BUDGETS,
  DEMO_CATEGORIES,
  DEMO_EXPENSES,
  DEMO_FEEDBACK,
  DEMO_NOTIFICATIONS,
  type NotificationItem,
} from '../data/demoData';
import {
  analyticsApi,
  budgetsApi,
  categoriesApi,
  expensesApi,
  feedbackApi,
  notificationsApi,
} from '../services/userApi';
import { fromCents, toCents } from '../utils/currency';
import { useAuth } from './AuthContext';

interface FinanceContextValue {
  categories: CategoryDTO[];
  expenses: ExpenseDTO[];
  budgets: BudgetDTO[];
  notifications: NotificationItem[];
  feedbackList: FeedbackDTO[];
  currentBudget: BudgetDTO | null;
  standardMonthlyLimit: number;
  currentMonthSpent: number;
  remainingBalance: number;
  utilizationPercent: number;
  unreadNotificationsCount: number;
  loadingData: boolean;
  dataError: string | null;
  refreshAll: () => Promise<void>;
  addExpense: (input: ExpenseInput) => Promise<void>;
  updateExpense: (id: string, input: ExpenseInput) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  saveBudget: (input: BudgetInput) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  submitFeedback: (input: FeedbackInput) => Promise<void>;
  downloadCsvReport: (month: number, year: number) => Promise<void>;
}

const DEMO_FINANCE_STORAGE_KEY = 'em_demo_finance_state_v1';

interface StoredDemoFinanceState {
  expenses: ExpenseDTO[];
  budgets: BudgetDTO[];
  notifications: NotificationItem[];
  feedbackList: FeedbackDTO[];
  standardMonthlyLimit?: number;
}

function loadStoredDemoFinanceState(): StoredDemoFinanceState | null {
  try {
    const raw = localStorage.getItem(DEMO_FINANCE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDemoFinanceState>;
    if (!Array.isArray(parsed.budgets) || !Array.isArray(parsed.expenses)) {
      return null;
    }
    return {
      expenses: parsed.expenses,
      budgets: parsed.budgets,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : DEMO_NOTIFICATIONS,
      feedbackList: Array.isArray(parsed.feedbackList)
        ? parsed.feedbackList
        : DEMO_FEEDBACK,
      standardMonthlyLimit:
        typeof parsed.standardMonthlyLimit === 'number' &&
        parsed.standardMonthlyLimit > 0
          ? parsed.standardMonthlyLimit
          : undefined,
    };
  } catch {
    return null;
  }
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isDemoMode } = useAuth();
  const initialDemo = useMemo(
    () => (isDemoMode ? loadStoredDemoFinanceState() : null),
    [isDemoMode]
  );

  const [categories, setCategories] = useState<CategoryDTO[]>(() =>
    isDemoMode ? DEMO_CATEGORIES : []
  );
  const [expenses, setExpenses] = useState<ExpenseDTO[]>(() =>
    isDemoMode ? (initialDemo?.expenses ?? DEMO_EXPENSES) : []
  );
  const [budgets, setBudgets] = useState<BudgetDTO[]>(() =>
    isDemoMode ? (initialDemo?.budgets ?? DEMO_BUDGETS) : []
  );
  const [standardMonthlyLimit, setStandardMonthlyLimit] = useState<number>(
    () =>
      initialDemo?.standardMonthlyLimit ??
      initialDemo?.budgets?.[0]?.totalLimit ??
      DEMO_BUDGETS[0]?.totalLimit ??
      25000
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    isDemoMode ? (initialDemo?.notifications ?? DEMO_NOTIFICATIONS) : []
  );
  const [feedbackList, setFeedbackList] = useState<FeedbackDTO[]>(() =>
    isDemoMode ? (initialDemo?.feedbackList ?? DEMO_FEEDBACK) : []
  );
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    if (!isDemoMode) return;
    try {
      const payload: StoredDemoFinanceState = {
        expenses,
        budgets,
        notifications,
        feedbackList,
        standardMonthlyLimit,
      };
      localStorage.setItem(DEMO_FINANCE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    isDemoMode,
    expenses,
    budgets,
    notifications,
    feedbackList,
    standardMonthlyLimit,
  ]);

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated || isDemoMode) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [cats, expRes, budgetHistory, notifRes, fbList] = await Promise.all([
        categoriesApi.list(),
        expensesApi.list({ page: 1, limit: 100 }),
        budgetsApi.getHistory(1, 24),
        notificationsApi.list(1, 50),
        feedbackApi.listMine(),
      ]);
      setCategories(cats);
      setExpenses(expRes.items);
      setBudgets(budgetHistory);
      if (budgetHistory[0]?.totalLimit) {
        setStandardMonthlyLimit(budgetHistory[0].totalLimit);
      }
      setNotifications(
        notifRes.items.map((n) => ({
          id: n.id,
          type: n.type === 'MAINTENANCE' ? 'ANNOUNCEMENT' : n.type,
          title: n.title,
          message: n.message,
          isRead: n.isRead,
          createdAt: n.createdAt,
        }))
      );
      setFeedbackList(fbList);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Failed to load financial data'
      );
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated, isDemoMode]);

  useEffect(() => {
    if (isAuthenticated && !isDemoMode) {
      void refreshAll();
    }
  }, [isAuthenticated, isDemoMode, refreshAll]);

  const currentBudget = useMemo(() => {
    const exact = budgets.find(
      (b) => b.month === currentMonth && b.year === currentYear
    );
    if (exact) return exact;
    if (!isDemoMode || standardMonthlyLimit <= 0) return null;
    const nowIso = new Date().toISOString();
    return {
      id: `budget-${currentYear}-${currentMonth}`,
      userId: user?.id ?? 'demo-user-1',
      month: currentMonth,
      year: currentYear,
      currency: user?.preferredCurrency ?? 'INR',
      totalLimit: standardMonthlyLimit,
      categoryLimits: budgets[0]?.categoryLimits ?? [],
      alertsSent: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }, [budgets, currentMonth, currentYear, isDemoMode, standardMonthlyLimit, user]);

  const currentMonthSpent = useMemo(() => {
    const totalCents = expenses
      .filter((exp) => {
        const d = new Date(exp.transactionDate);
        return (
          d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear
        );
      })
      .reduce((sum, exp) => sum + toCents(exp.amount), 0);
    return fromCents(totalCents);
  }, [expenses, currentMonth, currentYear]);

  const remainingBalance = useMemo(() => {
    if (!currentBudget) return 0;
    return fromCents(
      toCents(currentBudget.totalLimit) - toCents(currentMonthSpent)
    );
  }, [currentBudget, currentMonthSpent]);

  const utilizationPercent = useMemo(() => {
    if (!currentBudget || currentBudget.totalLimit <= 0) return 0;
    return Number(
      ((currentMonthSpent / currentBudget.totalLimit) * 100).toFixed(1)
    );
  }, [currentBudget, currentMonthSpent]);

  // Demo-only alert evaluation
  const evaluateDemoAlerts = (
    nextExpenses: ExpenseDTO[],
    targetMonth: number,
    targetYear: number
  ) => {
    const budget = budgets.find(
      (b) => b.month === targetMonth && b.year === targetYear
    );
    if (!budget || budget.totalLimit <= 0) return;

    const spentCents = nextExpenses
      .filter((exp) => {
        const d = new Date(exp.transactionDate);
        return (
          d.getMonth() + 1 === targetMonth && d.getFullYear() === targetYear
        );
      })
      .reduce((sum, exp) => sum + toCents(exp.amount), 0);

    const pct = (fromCents(spentCents) / budget.totalLimit) * 100;
    const checks: Array<{
      condition: boolean;
      level: BudgetAlertLevel;
      type: NotificationItem['type'];
      title: string;
      message: string;
    }> = [
      {
        condition: pct >= 80 && pct < 100,
        level: BUDGET_ALERT_LEVELS.WARNING_80,
        type: 'BUDGET_80',
        title: '80% Monthly Budget Reached',
        message: `You have spent ${pct.toFixed(1)}% of your ${targetMonth}/${targetYear} budget.`,
      },
      {
        condition: pct >= 100 && pct <= 100.01,
        level: BUDGET_ALERT_LEVELS.LIMIT_100,
        type: 'BUDGET_100',
        title: '100% Monthly Budget Used',
        message: `You have reached 100% of your ${targetMonth}/${targetYear} budget limit.`,
      },
      {
        condition: pct > 100.01,
        level: BUDGET_ALERT_LEVELS.EXCEEDED,
        type: 'BUDGET_EXCEEDED',
        title: 'Monthly Budget Exceeded',
        message: `Your spending is now at ${pct.toFixed(1)}% of your ${targetMonth}/${targetYear} budget.`,
      },
    ];

    const newAlerts: NotificationItem[] = [];
    const newLevels = [...budget.alertsSent];
    for (const c of checks) {
      if (!c.condition) continue;
      const dedupeKey = `budget-${targetYear}-${targetMonth}-${c.level}`;
      if (
        !newLevels.includes(c.level) &&
        !notifications.some((n) => n.dedupeKey === dedupeKey)
      ) {
        newLevels.push(c.level);
        newAlerts.push({
          id: `notif-${Date.now()}-${c.level}`,
          type: c.type,
          title: c.title,
          message: c.message,
          dedupeKey,
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    if (newAlerts.length > 0) {
      setNotifications((prev) => [...newAlerts, ...prev]);
      setBudgets((prev) =>
        prev.map((b) =>
          b.id === budget.id ? { ...b, alertsSent: newLevels } : b
        )
      );
    }
  };

  const addExpense = async (input: ExpenseInput) => {
    if (!isDemoMode) {
      await expensesApi.create(input);
      await refreshAll();
      return;
    }

    const category = categories.find((c) => c.id === input.categoryId);
    const nowIso = new Date().toISOString();
    const newExpense: ExpenseDTO = {
      id: `exp-${Date.now()}`,
      userId: user?.id ?? 'demo-user-1',
      categoryId: input.categoryId,
      categoryName: category?.name ?? 'Others',
      categoryColor: category?.color ?? '#64748B',
      amount: input.amount,
      currency: user?.preferredCurrency ?? 'INR',
      description: input.description,
      transactionDate: new Date(input.transactionDate).toISOString(),
      paymentMethod: input.paymentMethod,
      notes: input.notes,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const next = [newExpense, ...expenses];
    setExpenses(next);
    const d = new Date(newExpense.transactionDate);
    evaluateDemoAlerts(next, d.getMonth() + 1, d.getFullYear());
  };

  const updateExpense = async (id: string, input: ExpenseInput) => {
    if (!isDemoMode) {
      await expensesApi.update(id, input);
      await refreshAll();
      return;
    }

    const category = categories.find((c) => c.id === input.categoryId);
    const next = expenses.map((exp) =>
      exp.id === id
        ? {
            ...exp,
            categoryId: input.categoryId,
            categoryName: category?.name ?? 'Others',
            categoryColor: category?.color ?? '#64748B',
            amount: input.amount,
            description: input.description,
            transactionDate: new Date(input.transactionDate).toISOString(),
            paymentMethod: input.paymentMethod,
            notes: input.notes,
            updatedAt: new Date().toISOString(),
          }
        : exp
    );
    setExpenses(next);
    const d = new Date(input.transactionDate);
    evaluateDemoAlerts(next, d.getMonth() + 1, d.getFullYear());
  };

  const deleteExpense = async (id: string) => {
    if (!isDemoMode) {
      await expensesApi.remove(id);
      await refreshAll();
      return;
    }
    setExpenses((prev) => prev.filter((exp) => exp.id !== id));
  };

  const saveBudget = async (input: BudgetInput) => {
    setStandardMonthlyLimit(input.totalLimit);
    if (!isDemoMode) {
      await budgetsApi.upsert(input);
      await refreshAll();
      return;
    }

    const nowIso = new Date().toISOString();
    const existing = budgets.find(
      (b) => b.month === input.month && b.year === input.year
    );
    if (existing) {
      setBudgets((prev) =>
        prev.map((b) =>
          b.id === existing.id
            ? {
                ...b,
                totalLimit: input.totalLimit,
                categoryLimits: input.categoryLimits,
                currency: user?.preferredCurrency ?? b.currency,
                updatedAt: nowIso,
              }
            : b
        )
      );
    } else {
      setBudgets((prev) => [
        {
          id: `budget-${input.year}-${input.month}`,
          userId: user?.id ?? 'demo-user-1',
          month: input.month,
          year: input.year,
          currency: user?.preferredCurrency ?? 'INR',
          totalLimit: input.totalLimit,
          categoryLimits: input.categoryLimits,
          alertsSent: [],
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        ...prev,
      ]);
    }
  };

  const markNotificationRead = async (id: string) => {
    if (!isDemoMode) {
      await notificationsApi.markRead(id);
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const markAllNotificationsRead = async () => {
    if (!isDemoMode) {
      await notificationsApi.markAllRead();
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const submitFeedback = async (input: FeedbackInput) => {
    if (!isDemoMode) {
      const created = await feedbackApi.submit(input);
      setFeedbackList((prev) => [created, ...prev]);
      return;
    }
    const nowIso = new Date().toISOString();
    setFeedbackList((prev) => [
      {
        id: `fb-${Date.now()}`,
        userId: user?.id ?? 'demo-user-1',
        type: input.type,
        subject: input.subject,
        message: input.message,
        status: 'OPEN',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      ...prev,
    ]);
  };

  const downloadCsvReport = async (month: number, year: number) => {
    if (!isDemoMode) {
      const blob = await analyticsApi.downloadReportCsv(month, year);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `expense-report-${year}-${String(month).padStart(2, '0')}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      return;
    }

    const monthExpenses = expenses.filter((e) => {
      const d = new Date(e.transactionDate);
      return d.getMonth() + 1 === month && d.getFullYear() === year;
    });
    const header = [
      'Date',
      'Description',
      'Category',
      'Payment Method',
      'Amount',
      'Currency',
      'Notes',
    ];
    const sanitizeCell = (val: string) => {
      const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = monthExpenses.map((e) => [
      e.transactionDate.slice(0, 10),
      sanitizeCell(e.description),
      sanitizeCell(e.categoryName ?? 'Others'),
      e.paymentMethod,
      e.amount.toFixed(2),
      e.currency,
      sanitizeCell(e.notes ?? ''),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expense-report-${year}-${String(month).padStart(2, '0')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  return (
    <FinanceContext.Provider
      value={{
        categories,
        expenses,
        budgets,
        notifications,
        feedbackList,
        currentBudget,
        standardMonthlyLimit,
        currentMonthSpent,
        remainingBalance,
        utilizationPercent,
        unreadNotificationsCount,
        loadingData,
        dataError,
        refreshAll,
        addExpense,
        updateExpense,
        deleteExpense,
        saveBudget,
        markNotificationRead,
        markAllNotificationsRead,
        submitFeedback,
        downloadCsvReport,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside FinanceProvider');
  }
  return ctx;
}
