import { Router } from 'express';
import {
  createUserCategory,
  deleteUserCategory,
  getUserCategories,
  updateUserCategory,
} from '../controllers/categoryController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { categoryCreateSchema, categoryUpdateSchema } from '../validators/index.js';

export const categoryRouter = Router();

categoryRouter.use(authenticate);
categoryRouter.get('/', getUserCategories);
categoryRouter.post('/', validateBody(categoryCreateSchema), createUserCategory);
categoryRouter.patch('/:id', validateBody(categoryUpdateSchema), updateUserCategory);
categoryRouter.delete('/:id', deleteUserCategory);
