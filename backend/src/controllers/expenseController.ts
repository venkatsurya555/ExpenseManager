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

export const createExpense = asyncHandler(async (req: Request, res: Response) => {
  const store = getDataStore();
  const user = req.user!;

  const category = await store.findCategoryById(req.body.categoryId);
  if (!category || (category.userId !== null && category.userId !== user.id)) {
    throw new AppError(400, 'INVALID_CATEGORY', 'Selected category does not exist');
  }
  if (!category.isActive) {
    throw new AppError(400, 'INACTIVE_CATEGORY', 'Selected category is inactive');
  }

  const created = await store.createExpense({
    userId: user.id,
    categoryId: req.body.categoryId,
    amount: req.body.amount,
    currency: user.preferredCurrency,
    description: req.body.description,
    transactionDate: req.body.transactionDate,
    paymentMethod: req.body.paymentMethod,
    notes: req.body.notes,
  });

  const txDate = new Date(created.transactionDate);
  await checkAndEmitBudgetAlerts(
    user.id,
    txDate.getUTCMonth() + 1,
    txDate.getUTCFullYear()
  );

  return sendSuccess(res, created, 201);
});

export const getExpenses = asyncHandler(async (req: Request, res: Response) => {
  const store = getDataStore();
  const { page, limit, skip } = parsePagination(req.query);
  const { items, total } = await store.listUserExpenses(
    req.user!.id,
    {
      search: req.query.search as string | undefined,
      categoryId: req.query.categoryId as string | undefined,
      paymentMethod: req.query.paymentMethod as any,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
    },
    { skip, limit }
  );

  return sendSuccess(res, items, 200, buildPaginationMeta(page, limit, total));
});

export const getExpenseById = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const expense = await store.findUserExpenseById(
      req.user!.id,
      String(req.params.id)
    );
    if (!expense) {
      throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense not found');
    }
    return sendSuccess(res, expense);
  }
);

export const updateExpense = asyncHandler(async (req: Request, res: Response) => {
  const store = getDataStore();
  const user = req.user!;

  if (req.body.categoryId) {
    const cat = await store.findCategoryById(req.body.categoryId);
    if (!cat || (cat.userId !== null && cat.userId !== user.id)) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Invalid category');
    }
  }

  const updated = await store.updateUserExpense(
    user.id,
    String(req.params.id),
    req.body
  );
  if (!updated) {
    throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense not found');
  }

  const txDate = new Date(updated.transactionDate);
  await checkAndEmitBudgetAlerts(
    user.id,
    txDate.getUTCMonth() + 1,
    txDate.getUTCFullYear()
  );

  return sendSuccess(res, updated);
});

export const deleteExpense = asyncHandler(async (req: Request, res: Response) => {
  const store = getDataStore();
  const deleted = await store.deleteUserExpense(
    req.user!.id,
    String(req.params.id)
  );
  if (!deleted) {
    throw new AppError(404, 'EXPENSE_NOT_FOUND', 'Expense not found');
  }
  return sendSuccess(res, { deleted: true });
});
