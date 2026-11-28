import { Router } from 'express';
import {
  getGoldRatesHandler,
  getLatestMetalRatesHandler,
  getMetalRatesAnalysisHandler,
  getMetalRatesHistoryHandler,
  getSilverRatesHandler,
} from '../controllers/metalRates.controller.js';

export const metalRatesRouter = Router();

metalRatesRouter.get('/latest', getLatestMetalRatesHandler);
metalRatesRouter.get('/gold', getGoldRatesHandler);
metalRatesRouter.get('/silver', getSilverRatesHandler);
metalRatesRouter.get('/history', getMetalRatesHistoryHandler);
metalRatesRouter.get('/analysis', getMetalRatesAnalysisHandler);
