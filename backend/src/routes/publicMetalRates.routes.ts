import {
  METAL_RATE_UNITS,
  metalCalculatorInputSchema,
  metalHistoryQuerySchema,
  type MetalRateUnit,
} from '@expensemanager/shared';
import { Router, type Request, type Response } from 'express';
import {
  calculatePublicMetalEstimate,
  getPublicLatestMetalRatesPayload,
  getPublicMetalRateAnalysis,
} from '../services/metalRates/publicMarketFeed.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const publicMetalRatesRouter = Router();

publicMetalRatesRouter.get(
  '/latest',
  asyncHandler(async (_req: Request, res: Response) => {
    const payload = await getPublicLatestMetalRatesPayload();
    sendSuccess(res, payload);
  })
);

publicMetalRatesRouter.get(
  '/analysis',
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = metalHistoryQuerySchema.parse({
      metalType: req.query.metalType || 'GOLD',
      purity: req.query.purity || '999',
      period: req.query.period || '30D',
    });
    const rawUnit = String(req.query.unit || 'GRAM').toUpperCase();
    const unit: MetalRateUnit = (
      METAL_RATE_UNITS as readonly string[]
    ).includes(rawUnit)
      ? (rawUnit as MetalRateUnit)
      : 'GRAM';

    const analysis = await getPublicMetalRateAnalysis({
      metalType: parsed.metalType,
      purity: parsed.purity,
      unit: parsed.metalType === 'GOLD' ? 'GRAM' : unit,
      period: parsed.period,
    });
    sendSuccess(res, analysis);
  })
);

publicMetalRatesRouter.post(
  '/calculate',
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = metalCalculatorInputSchema.parse(req.body);
    const estimate = await calculatePublicMetalEstimate(parsed);
    sendSuccess(res, estimate);
  })
);
