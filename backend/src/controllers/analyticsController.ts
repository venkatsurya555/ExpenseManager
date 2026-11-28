import type { Request, Response } from 'express';
import {
  generateUserMonthlyReport,
  getUserDashboardSummary,
  getUserTrends,
} from '../services/analyticsService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function parseMonthYear(query: Record<string, unknown>) {
  const now = new Date();
  const rawMonth = Number(query.month ?? now.getUTCMonth() + 1);
  const rawYear = Number(query.year ?? now.getUTCFullYear());
  const month = rawMonth >= 1 && rawMonth <= 12 ? rawMonth : now.getUTCMonth() + 1;
  const year = rawYear >= 2020 && rawYear <= 2100 ? rawYear : now.getUTCFullYear();
  return { month, year };
}

export const getDashboardAnalytics = asyncHandler(
  async (req: Request, res: Response) => {
    const { month, year } = parseMonthYear(req.query);
    const data = await getUserDashboardSummary(req.user!.id, month, year);
    return sendSuccess(res, data);
  }
);

export const getTrendsAnalytics = asyncHandler(
  async (req: Request, res: Response) => {
    const { month, year } = parseMonthYear(req.query);
    const data = await getUserTrends(req.user!.id, month, year);
    return sendSuccess(res, data);
  }
);

export const getMonthlyReport = asyncHandler(
  async (req: Request, res: Response) => {
    const { month, year } = parseMonthYear(req.query);
    const format = String(req.query.format ?? 'json').toLowerCase();
    const report = await generateUserMonthlyReport(req.user!.id, month, year);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="expense-report-${year}-${String(month).padStart(2, '0')}.csv"`
      );
      return res.status(200).send(report.csv);
    }

    return sendSuccess(res, report);
  }
);
