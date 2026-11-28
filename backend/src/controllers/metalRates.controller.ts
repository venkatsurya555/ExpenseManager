import {
  METAL_RATE_UNITS,
  metalCalculatorInputSchema,
  metalHistoryQuerySchema,
  type MetalRateUnit,
} from '@expensemanager/shared';
import type { Request, Response } from 'express';
import { calculateMetalEstimate } from '../services/metalRates/priceCalculator.service.js';
import { analyzeMetalRateHistory } from '../services/metalRates/rateAnalyzer.service.js';
import { getLatestMetalRatesPayload } from '../services/metalRates/rateScheduler.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getLatestMetalRatesHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const payload = await getLatestMetalRatesPayload();
    sendSuccess(res, payload);
  }
);

export const getGoldRatesHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const payload = await getLatestMetalRatesPayload();
    sendSuccess(res, {
      currency: payload.currency,
      timezone: payload.timezone,
      unit: 'GRAM',
      purities: payload.goldPerGram,
      comparison: payload.comparison.gold24k,
      feeds: payload.feeds,
      cache: payload.cache,
    });
  }
);

export const getSilverRatesHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const payload = await getLatestMetalRatesPayload();
    sendSuccess(res, {
      currency: payload.currency,
      timezone: payload.timezone,
      purity: '999',
      perGram: payload.silver999PerGram,
      perKg: payload.silver999PerKg,
      comparison: payload.comparison.silver999PerGram,
      feeds: payload.feeds,
      cache: payload.cache,
    });
  }
);

export const getMetalRatesHistoryHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = metalHistoryQuerySchema.parse({
      metalType: req.query.metalType || 'GOLD',
      purity: req.query.purity || '999',
      period: req.query.period || '30D',
    });
    const rawUnit = String(req.query.unit || 'GRAM').toUpperCase();
    const unit: MetalRateUnit = (METAL_RATE_UNITS as readonly string[]).includes(
      rawUnit
    )
      ? (rawUnit as MetalRateUnit)
      : 'GRAM';

    const analysis = await analyzeMetalRateHistory({
      metalType: parsed.metalType,
      purity: parsed.purity,
      unit: parsed.metalType === 'GOLD' ? 'GRAM' : unit,
      period: parsed.period,
    });

    sendSuccess(res, {
      metalType: analysis.metalType,
      purity: analysis.purity,
      unit: analysis.unit,
      period: analysis.period,
      timezone: analysis.timezone,
      dataAvailable: analysis.dataAvailable,
      history: analysis.history,
    });
  }
);

export const getMetalRatesAnalysisHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = metalHistoryQuerySchema.parse({
      metalType: req.query.metalType || 'GOLD',
      purity: req.query.purity || '999',
      period: req.query.period || '30D',
    });
    const rawUnit = String(req.query.unit || 'GRAM').toUpperCase();
    const unit: MetalRateUnit = (METAL_RATE_UNITS as readonly string[]).includes(
      rawUnit
    )
      ? (rawUnit as MetalRateUnit)
      : 'GRAM';

    const analysis = await analyzeMetalRateHistory({
      metalType: parsed.metalType,
      purity: parsed.purity,
      unit: parsed.metalType === 'GOLD' ? 'GRAM' : unit,
      period: parsed.period,
    });

    sendSuccess(res, analysis);
  }
);

export const calculateMetalSavingsHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = metalCalculatorInputSchema.parse(req.body);
    const estimate = await calculateMetalEstimate(parsed);
    sendSuccess(res, estimate);
  }
);
