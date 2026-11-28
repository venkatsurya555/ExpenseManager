import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  getExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  expenseFilterQuerySchema,
  expenseInputSchema,
  expenseUpdateSchema,
} from '../validators/index.js';

export const expenseRouter = Router();

expenseRouter.use(authenticate);
expenseRouter.post('/', validateBody(expenseInputSchema), createExpense);
expenseRouter.get('/', validateQuery(expenseFilterQuerySchema), getExpenses);
expenseRouter.get('/:id', getExpenseById);
expenseRouter.patch('/:id', validateBody(expenseUpdateSchema), updateExpense);
expenseRouter.delete('/:id', deleteExpense);
