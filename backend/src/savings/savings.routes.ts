import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { calculateMetalSavingsHandler } from '../controllers/metalRates.controller.js';
import { authenticate } from '../middleware/auth.js';
import { metalRatesRouter } from '../routes/metalRates.routes.js';
import {
  createSavingsTransactionIntentHandler,
  getSavingsDashboardHandler,
  getSavingsTransactionByIdHandler,
  getSmartSuggestionHandler,
  listSavingsTransactionsHandler,
  saveAllocationPlanHandler,
} from './savings.controller.js';

export const savingsRouter = Router();

const savingsTxLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.nodeEnv === 'test' ? 500 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many investment requests. Please wait before retrying.',
    },
  },
});

savingsRouter.use(authenticate);

savingsRouter.use('/rates', metalRatesRouter);
savingsRouter.post('/calculate', calculateMetalSavingsHandler);

savingsRouter.get('/dashboard', getSavingsDashboardHandler);
savingsRouter.get('/suggestions', getSmartSuggestionHandler);
savingsRouter.put('/allocations', saveAllocationPlanHandler);
savingsRouter.get('/transactions', listSavingsTransactionsHandler);
savingsRouter.get('/transactions/:id', getSavingsTransactionByIdHandler);
savingsRouter.post(
  '/transactions',
  savingsTxLimiter,
  createSavingsTransactionIntentHandler
);
