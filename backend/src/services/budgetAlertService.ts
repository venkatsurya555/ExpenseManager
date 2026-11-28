import {
  BUDGET_ALERT_LEVELS,
  USER_ROLES,
  type BudgetAlertLevel,
  type UserProfile,
} from '@expensemanager/shared';
import { sumAmounts } from '../utils/money.js';
import { getDataStore } from './dataStore.js';

export async function ensureMonthlyBudgetReminder(
  user: UserProfile,
  month: number,
  year: number
) {
  if (!user.monthlyReminderEnabled || user.role !== USER_ROLES.USER) return;

  const store = getDataStore();
  const dedupeKey = `reminder-${year}-${month}`;
  const existingReminder = await store.findNotificationByDedupe(
    user.id,
    dedupeKey
  );
  if (existingReminder) return;

  const budget = await store.findUserBudgetForMonth(user.id, month, year);
  const monthLabel = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(
    'en-US',
    { month: 'long', year: 'numeric', timeZone: 'UTC' }
  );

  await store.createNotification({
    recipientId: user.id,
    type: 'MONTHLY_REMINDER',
    title: budget
      ? `${monthLabel} Budget Active`
      : `Set Your ${monthLabel} Budget`,
    message: budget
      ? `Your ${monthLabel} budget is active. Keep logging daily expenses to stay on track.`
      : `You haven't set a spending limit for ${monthLabel} yet. Set a monthly budget to unlock 80% and 100% alerts.`,
    dedupeKey,
  });
}

export async function checkAndEmitBudgetAlerts(
  userId: string,
  month: number,
  year: number
) {
  const store = getDataStore();
  const budget = await store.findUserBudgetForMonth(userId, month, year);
  if (!budget || budget.totalLimit <= 0) return;

  const startIso = new Date(Date.UTC(year, month - 1, 1)).toISOString();
  const endIso = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999)).toISOString();
  const monthExpenses = await store.listAllUserExpensesInRange(
    userId,
    startIso,
    endIso
  );

  const totalSpent = sumAmounts(monthExpenses.map((e) => e.amount));
  const utilization = (totalSpent / budget.totalLimit) * 100;

  const checks: Array<{
    condition: boolean;
    level: BudgetAlertLevel;
    type: 'BUDGET_80' | 'BUDGET_100' | 'BUDGET_EXCEEDED';
    title: string;
    message: string;
  }> = [
    {
      condition: utilization >= 80 && utilization < 100,
      level: BUDGET_ALERT_LEVELS.WARNING_80,
      type: 'BUDGET_80',
      title: '80% Monthly Budget Reached',
      message: `You have utilized ${utilization.toFixed(1)}% of your ${month}/${year} budget.`,
    },
    {
      condition: utilization >= 100 && utilization <= 100.01,
      level: BUDGET_ALERT_LEVELS.LIMIT_100,
      type: 'BUDGET_100',
      title: '100% Monthly Budget Used',
      message: `You have reached 100% of your ${month}/${year} budget limit.`,
    },
    {
      condition: utilization > 100.01,
      level: BUDGET_ALERT_LEVELS.EXCEEDED,
      type: 'BUDGET_EXCEEDED',
      title: 'Monthly Budget Exceeded',
      message: `Your spending is now at ${utilization.toFixed(1)}% of your ${month}/${year} budget.`,
    },
  ];

  const nextAlertsSent = [...budget.alertsSent];
  let updated = false;

  for (const check of checks) {
    if (!check.condition) continue;
    const dedupeKey = `budget-${year}-${month}-${check.level}`;
    const alreadyInBudget = nextAlertsSent.includes(check.level);
    const alreadyInDb = await store.findNotificationByDedupe(userId, dedupeKey);

    if (!alreadyInBudget && !alreadyInDb) {
      await store.createNotification({
        recipientId: userId,
        type: check.type,
        title: check.title,
        message: check.message,
        dedupeKey,
      });
      nextAlertsSent.push(check.level);
      updated = true;
    }
  }

  if (updated) {
    await store.updateUserBudget(userId, budget.id, {
      alertsSent: nextAlertsSent,
    });
  }
}
