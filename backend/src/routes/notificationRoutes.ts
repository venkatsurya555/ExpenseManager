import { Router } from 'express';
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';

export const notificationRouter = Router();

notificationRouter.use(authenticate);
notificationRouter.get('/', getNotifications);
notificationRouter.patch('/read-all', markAllNotificationsAsRead);
notificationRouter.patch('/:id/read', markNotificationAsRead);
