import type { Request, Response } from 'express';
import { checkAndEmitBudgetAlerts } from '../services/budgetAlertService.js';
import { getDataStore } from '../services/dataStore.js';
import { AppError } from '../utils/AppError.js';
import {
  buildPaginationMeta,
  parsePagination,
  sendSuccess,
} from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { fromCents, sumAmounts, toCents } from '../utils/money.js';

export const upsertBudget = asyncHandler(async (req: Request, res: Response) => {
  const store = getDataStore();
  const user = req.user!;

  const budget = await store.upsertMonthlyBudget({
    userId: user.id,
    month: req.body.month,
    year: req.body.year,
    currency: user.preferredCurrency,
    totalLimit: req.body.totalLimit,
    categoryLimits: req.body.categoryLimits ?? [],
  });

  if (!user.onboardingCompleted) {
    await store.updateUserProfile(user.id, { onboardingCompleted: true });
  }

  await checkAndEmitBudgetAlerts(user.id, budget.month, budget.year);

  return sendSuccess(res, budget, 201);
});

export const completeOnboarding = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const user = req.user!;
    const now = new Date();
    const month = Number(req.body.month ?? now.getUTCMonth() + 1);
    const year = Number(req.body.year ?? now.getUTCFullYear());
    const totalLimit = Number(req.body.totalLimit);
    const categoryLimits: Array<{ categoryId: string; limit: number }> =
      req.body.categoryLimits ?? [];

    if (!Number.isFinite(totalLimit) || totalLimit <= 0) {
      throw new AppError(
        400,
        'INVALID_BUDGET_LIMIT',
        'Total monthly spending limit must be greater than zero'
      );
    }

    const totalAllocated = fromCents(
      categoryLimits.reduce((sum, item) => sum + toCents(item.limit), 0)
    );
    if (totalAllocated > totalLimit) {
      throw new AppError(
        400,
        'ALLOCATION_EXCEEDS_LIMIT',
        'Total category allocations cannot exceed monthly spending limit'
      );
    }

    const budget = await store.upsertMonthlyBudget({
      userId: user.id,
      month,
      year,
      currency: user.preferredCurrency,
      totalLimit,
      categoryLimits,
    });

    const updatedUser = await store.updateUserProfile(user.id, {
      onboardingCompleted: true,
    });

    await checkAndEmitBudgetAlerts(user.id, budget.month, budget.year);

    return sendSuccess(
      res,
      {
        budget,
        user: updatedUser ?? { ...user, onboardingCompleted: true },
      },
      201
    );
  }
);

export const getCurrentBudget = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const now = new Date();
    const month = Number(req.query.month ?? now.getUTCMonth() + 1);
    const year = Number(req.query.year ?? now.getUTCFullYear());

    const budget = await store.findUserBudgetForMonth(
      req.user!.id,
      month,
      year
    );

    const startIso = new Date(Date.UTC(year, month - 1, 1)).toISOString();
    const endIso = new Date(
      Date.UTC(year, month, 0, 23, 59, 59, 999)
    ).toISOString();
    const monthExpenses = await store.listAllUserExpensesInRange(
      req.user!.id,
      startIso,
      endIso
    );
    const spent = sumAmounts(monthExpenses.map((e) => e.amount));
    const totalLimit = budget?.totalLimit ?? 0;
    const remaining =
      totalLimit > 0 ? fromCents(toCents(totalLimit) - toCents(spent)) : 0;
    const utilizationPercent =
      totalLimit > 0 ? Number(((spent / totalLimit) * 100).toFixed(1)) : 0;

    return sendSuccess(res, {
      budget,
      month,
      year,
      spent,
      remaining,
      utilizationPercent,
    });
  }
);

export const getBudgetHistory = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const { page, limit, skip } = parsePagination(req.query);
    const { items, total } = await store.listUserBudgets(req.user!.id, {
      skip,
      limit,
    });

    const enriched = await Promise.all(
      items.map(async (b) => {
        const startIso = new Date(Date.UTC(b.year, b.month - 1, 1)).toISOString();
        const endIso = new Date(
          Date.UTC(b.year, b.month, 0, 23, 59, 59, 999)
        ).toISOString();
        const monthExp = await store.listAllUserExpensesInRange(
          req.user!.id,
          startIso,
          endIso
        );
        const spent = sumAmounts(monthExp.map((e) => e.amount));
        return {
          ...b,
          spent,
          utilizationPercent:
            b.totalLimit > 0
              ? Number(((spent / b.totalLimit) * 100).toFixed(1))
              : 0,
        };
      })
    );

    return sendSuccess(
      res,
      enriched,
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

export const updateBudget = asyncHandler(async (req: Request, res: Response) => {
  const store = getDataStore();
  const updated = await store.updateUserBudget(
    req.user!.id,
    String(req.params.id),
    req.body
  );
  if (!updated) {
    throw new AppError(404, 'BUDGET_NOT_FOUND', 'Budget not found');
  }
  await checkAndEmitBudgetAlerts(req.user!.id, updated.month, updated.year);
  return sendSuccess(res, updated);
});
