import { Router, type Request, type Response } from 'express';
import { getGrowwTopVolumeStocks } from '../services/stocks/growwStocks.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const publicStocksRouter = Router();

publicStocksRouter.get(
  '/top',
  asyncHandler(async (req: Request, res: Response) => {
    const limit = Number(req.query.limit ?? 10);
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const payload = await getGrowwTopVolumeStocks(limit, forceRefresh);
    sendSuccess(res, payload);
  })
);
