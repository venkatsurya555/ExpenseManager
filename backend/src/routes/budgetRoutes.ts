import { Router } from 'express';
import {
  getBudgetHistory,
  getCurrentBudget,
  updateBudget,
  upsertBudget,
} from '../controllers/budgetController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { budgetInputSchema, budgetUpdateSchema } from '../validators/index.js';

export const budgetRouter = Router();

budgetRouter.use(authenticate);
budgetRouter.post('/', validateBody(budgetInputSchema), upsertBudget);
budgetRouter.get('/current', getCurrentBudget);
budgetRouter.get('/history', getBudgetHistory);
budgetRouter.patch('/:id', validateBody(budgetUpdateSchema), updateBudget);
