import { Router } from 'express';
import { adminRouter } from './adminRoutes.js';
import { analyticsRouter } from './analyticsRoutes.js';
import { authRouter } from './authRoutes.js';
import { budgetRouter } from './budgetRoutes.js';
import { categoryRouter } from './categoryRoutes.js';
import { expenseRouter } from './expenseRoutes.js';
import { feedbackRouter } from './feedbackRoutes.js';
import { notificationRouter } from './notificationRoutes.js';
import { userRouter } from './userRoutes.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', userRouter);
apiRouter.use('/expenses', expenseRouter);
apiRouter.use('/budgets', budgetRouter);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/analytics', analyticsRouter);
apiRouter.use('/notifications', notificationRouter);
apiRouter.use('/feedback', feedbackRouter);
apiRouter.use('/admin', adminRouter);
