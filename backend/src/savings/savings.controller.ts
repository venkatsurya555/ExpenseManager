import {
  SMART_SAVINGS_STRATEGIES,
  savingsAllocationInputSchema,
  savingsTransactionIntentSchema,
  type SmartSavingsStrategy,
} from '@expensemanager/shared';
import type { Request, Response } from 'express';
import { getDataStore } from '../services/dataStore.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  calculateSmartAllocations,
  getMonthlyUnspentSummary,
  getSavingsDashboard,
  initiateVerifiedInvestmentTransaction,
  saveUserAllocationPlan,
} from './savings.service.js';

function parseMonthYear(req: Request): { month: number; year: number } {
  const now = new Date();
  const month = Number(req.query.month) || now.getUTCMonth() + 1;
  const year = Number(req.query.year) || now.getUTCFullYear();
  if (month < 1 || month > 12 || year < 2020 || year > 2100) {
    throw new AppError(400, 'INVALID_PERIOD', 'Invalid month or year parameter');
  }
  return { month, year };
}

export const getSavingsDashboardHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { month, year } = parseMonthYear(req);
    const dashboard = await getSavingsDashboard(
      req.user!.id,
      month,
      year,
      req.user!.preferredCurrency
    );
    sendSuccess(res, dashboard);
  }
);

export const getSmartSuggestionHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { month, year } = parseMonthYear(req);
    const rawStrategy = String(req.query.strategy || 'BALANCED').toUpperCase();
    const strategy = (SMART_SAVINGS_STRATEGIES as readonly string[]).includes(
      rawStrategy
    )
      ? (rawStrategy as SmartSavingsStrategy)
      : 'BALANCED';

    const summary = await getMonthlyUnspentSummary(
      req.user!.id,
      month,
      year,
      req.user!.preferredCurrency
    );
    const overrideAmount =
      req.query.amount !== undefined ? Number(req.query.amount) : undefined;
    const baseAmount =
      overrideAmount !== undefined && Number.isFinite(overrideAmount) && overrideAmount >= 0
        ? overrideAmount
        : summary.unspentBudget;

    const allocations = calculateSmartAllocations(baseAmount, strategy);

    sendSuccess(res, {
      strategy,
      availableAmount: baseAmount,
      allocations,
      requiresExplicitConfirmation: true,
      advisoryNotice:
        'Suggestion only — allocations are never transferred or invested automatically without your explicit confirmation.',
    });
  }
);

export const saveAllocationPlanHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = savingsAllocationInputSchema.parse(req.body);
    const saved = await saveUserAllocationPlan(
      req.user!.id,
      req.user!.name,
      req.user!.preferredCurrency,
      parsed
    );
    sendSuccess(res, saved);
  }
);

export const createSavingsTransactionIntentHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = savingsTransactionIntentSchema.parse(req.body);
    const tx = await initiateVerifiedInvestmentTransaction(
      req.user!.id,
      req.user!.name,
      req.user!.preferredCurrency,
      parsed
    );
    sendSuccess(res, tx, 201);
  }
);

export const listSavingsTransactionsHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const items = await store.listUserSavingsTransactions(req.user!.id);
    sendSuccess(res, items);
  }
);

export const getSavingsTransactionByIdHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const items = await store.listUserSavingsTransactions(req.user!.id);
    const match = items.find((t) => t.id === req.params.id);
    if (!match) {
      throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Savings transaction not found');
    }
    sendSuccess(res, match);
  }
);
