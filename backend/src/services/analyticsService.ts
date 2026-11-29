import type { CurrencyCode } from '@expensemanager/shared';
import { fromCents, sumAmounts, toCents } from '../utils/money.js';
import { getDataStore } from './dataStore.js';

function monthBoundsUtc(month: number, year: number) {
  const startIso = new Date(Date.UTC(year, month - 1, 1)).toISOString();
  const endIso = new Date(
    Date.UTC(year, month, 0, 23, 59, 59, 999)
  ).toISOString();
  return { startIso, endIso };
}

export async function getUserDashboardSummary(
  userId: string,
  month: number,
  year: number
) {
  const store = getDataStore();
  const { startIso, endIso } = monthBoundsUtc(month, year);

  const [user, budget, monthExpenses, recent] = await Promise.all([
    store.findUserById(userId),
    store.findUserBudgetForMonth(userId, month, year),
    store.listAllUserExpensesInRange(userId, startIso, endIso),
    store.listUserExpenses(userId, {}, { skip: 0, limit: 5 }),
  ]);

  const totalSpent = sumAmounts(monthExpenses.map((e) => e.amount));
  const totalBudget = budget?.totalLimit ?? user?.monthlySpendingLimit ?? 0;
  const remainingBalance =
    totalBudget > 0 ? fromCents(toCents(totalBudget) - toCents(totalSpent)) : 0;
  const utilizationPercent =
    totalBudget > 0 ? Number(((totalSpent / totalBudget) * 100).toFixed(1)) : 0;

  // Daily breakdown
  const dailyMap = new Map<string, number>();
  for (const exp of monthExpenses) {
    const day = exp.transactionDate.slice(0, 10);
    dailyMap.set(day, fromCents(toCents(dailyMap.get(day) ?? 0) + toCents(exp.amount)));
  }

  // Category breakdown
  const catMap = new Map<
    string,
    { categoryId: string; name: string; color: string; amount: number }
  >();
  for (const exp of monthExpenses) {
    const existing = catMap.get(exp.categoryId);
    if (existing) {
      existing.amount = fromCents(toCents(existing.amount) + toCents(exp.amount));
    } else {
      catMap.set(exp.categoryId, {
        categoryId: exp.categoryId,
        name: exp.categoryName ?? 'Others',
        color: exp.categoryColor ?? '#64748B',
        amount: exp.amount,
      });
    }
  }

  return {
    month,
    year,
    totalBudget,
    totalSpent,
    remainingBalance,
    utilizationPercent,
    transactionCount: monthExpenses.length,
    dailySpending: Array.from(dailyMap.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    categoryBreakdown: Array.from(catMap.values()).sort(
      (a, b) => b.amount - a.amount
    ),
    recentTransactions: recent.items,
  };
}

export async function getUserTrends(
  userId: string,
  month: number,
  year: number
) {
  const store = getDataStore();
  const { startIso, endIso } = monthBoundsUtc(month, year);

  const prevDate = new Date(Date.UTC(year, month - 2, 1));
  const prevBounds = monthBoundsUtc(
    prevDate.getUTCMonth() + 1,
    prevDate.getUTCFullYear()
  );

  const [currentExpenses, prevExpenses] = await Promise.all([
    store.listAllUserExpensesInRange(userId, startIso, endIso),
    store.listAllUserExpensesInRange(
      userId,
      prevBounds.startIso,
      prevBounds.endIso
    ),
  ]);

  const currentTotal = sumAmounts(currentExpenses.map((e) => e.amount));
  const previousTotal = sumAmounts(prevExpenses.map((e) => e.amount));
  const changePercent =
    previousTotal > 0
      ? Number((((currentTotal - previousTotal) / previousTotal) * 100).toFixed(1))
      : 0;

  const weekly = [0, 0, 0, 0];
  for (const exp of currentExpenses) {
    const dayOfMonth = new Date(exp.transactionDate).getUTCDate();
    const idx = Math.min(3, Math.floor((dayOfMonth - 1) / 7));
    weekly[idx] = fromCents(toCents(weekly[idx]) + toCents(exp.amount));
  }

  return {
    currentTotal,
    previousTotal,
    changePercent,
    weeklyBreakdown: weekly.map((amount, idx) => ({
      week: `Week ${idx + 1}`,
      amount,
    })),
  };
}

function sanitizeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function generateUserMonthlyReport(
  userId: string,
  month: number,
  year: number
) {
  const store = getDataStore();
  const { startIso, endIso } = monthBoundsUtc(month, year);
  const items = await store.listAllUserExpensesInRange(userId, startIso, endIso);
  const totalSpent = sumAmounts(items.map((e) => e.amount));

  const header = [
    'Date',
    'Description',
    'Category',
    'Payment Method',
    'Amount',
    'Currency',
    'Notes',
  ];
  const rows = items.map((e) => [
    e.transactionDate.slice(0, 10),
    sanitizeCsvCell(e.description),
    sanitizeCsvCell(e.categoryName ?? 'Others'),
    e.paymentMethod,
    e.amount.toFixed(2),
    e.currency,
    sanitizeCsvCell(e.notes ?? ''),
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');

  return {
    month,
    year,
    count: items.length,
    totalSpent,
    expenses: items,
    csv,
  };
}

export async function getPlatformAggregatedAnalytics(
  currencyFilter?: CurrencyCode
) {
  const store = getDataStore();
  const allExpenses = await store.getAllExpensesForAggregation();

  const byCurrency = new Map<CurrencyCode, number>();
  for (const exp of allExpenses) {
    byCurrency.set(
      exp.currency,
      fromCents(toCents(byCurrency.get(exp.currency) ?? 0) + toCents(exp.amount))
    );
  }

  const scoped = currencyFilter
    ? allExpenses.filter((e) => e.currency === currencyFilter)
    : allExpenses;

  const categoryTotals = new Map<
    string,
    { name: string; count: number; totalAmount: number }
  >();
  const monthlyTotals = new Map<string, { month: string; volume: number; count: number }>();

  for (const exp of scoped) {
    const catName = exp.categoryName ?? 'Others';
    const c = categoryTotals.get(catName);
    if (c) {
      c.count += 1;
      c.totalAmount = fromCents(toCents(c.totalAmount) + toCents(exp.amount));
    } else {
      categoryTotals.set(catName, {
        name: catName,
        count: 1,
        totalAmount: exp.amount,
      });
    }

    const ym = exp.transactionDate.slice(0, 7);
    const m = monthlyTotals.get(ym);
    if (m) {
      m.count += 1;
      m.volume = fromCents(toCents(m.volume) + toCents(exp.amount));
    } else {
      monthlyTotals.set(ym, { month: ym, volume: exp.amount, count: 1 });
    }
  }

  return {
    totalTransactions: allExpenses.length,
    volumeByCurrency: Array.from(byCurrency.entries()).map(
      ([currency, totalAmount]) => ({ currency, totalAmount })
    ),
    categoryDistribution: Array.from(categoryTotals.values()).sort(
      (a, b) => b.totalAmount - a.totalAmount
    ),
    monthlyTrends: Array.from(monthlyTotals.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    ),
  };
}

export async function getAdminOverviewCharts() {
  const store = getDataStore();
  const [{ items: allUsers }, allExpenses] = await Promise.all([
    store.listUsers({ skip: 0, limit: 10000 }),
    store.getAllExpensesForAggregation(),
  ]);

  const now = new Date();
  const userGrowth: Array<{ month: string; users: number; active: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const endOfMonth = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 23, 59, 59, 999)
    );
    const upToMonth = allUsers.filter(
      (u) => new Date(u.createdAt).getTime() <= endOfMonth.getTime()
    );
    userGrowth.push({
      month: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      users: upToMonth.length,
      active: upToMonth.filter((u) => u.status === 'ACTIVE').length,
    });
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayCounts = new Map<string, number>();
  for (const name of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
    dayCounts.set(name, 0);
  }
  for (const exp of allExpenses) {
    const dayName = dayNames[new Date(exp.transactionDate).getUTCDay()];
    dayCounts.set(dayName, (dayCounts.get(dayName) ?? 0) + 1);
  }

  return {
    userGrowth,
    dailyTransactions: Array.from(dayCounts.entries()).map(
      ([day, transactions]) => ({ day, transactions })
    ),
  };
}
