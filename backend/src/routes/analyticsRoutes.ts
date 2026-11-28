import { Router } from 'express';
import {
  getDashboardAnalytics,
  getMonthlyReport,
  getTrendsAnalytics,
} from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/auth.js';

export const analyticsRouter = Router();

analyticsRouter.use(authenticate);
analyticsRouter.get('/dashboard', getDashboardAnalytics);
analyticsRouter.get('/trends', getTrendsAnalytics);
analyticsRouter.get('/report', getMonthlyReport);
