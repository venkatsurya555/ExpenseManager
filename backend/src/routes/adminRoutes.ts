import { Router } from 'express';
import {
  createAdminCategory,
  getAdminOverview,
  getAdminPlatformAnalytics,
  getAdminSettings,
  getAdminUserDetail,
  listAdminActivityLogs,
  listAdminAnnouncements,
  listAdminCategories,
  listAdminFeedback,
  listAdminUsers,
  publishAdminAnnouncement,
  updateAdminCategory,
  updateAdminFeedback,
  updateAdminSettings,
  updateAdminUserStatus,
} from '../controllers/adminController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  adminAnnouncementSchema,
  adminFeedbackUpdateSchema,
  adminSettingsUpdateSchema,
  adminUserStatusSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
} from '../validators/index.js';

export const adminRouter = Router();

adminRouter.use(authenticate, requireAdmin);

adminRouter.get('/overview', getAdminOverview);

adminRouter.get('/users', listAdminUsers);
adminRouter.get('/users/:id', getAdminUserDetail);
adminRouter.patch(
  '/users/:id/status',
  validateBody(adminUserStatusSchema),
  updateAdminUserStatus
);

adminRouter.get('/analytics', getAdminPlatformAnalytics);

adminRouter.get('/categories', listAdminCategories);
adminRouter.post(
  '/categories',
  validateBody(categoryCreateSchema),
  createAdminCategory
);
adminRouter.patch(
  '/categories/:id',
  validateBody(categoryUpdateSchema),
  updateAdminCategory
);

adminRouter.get('/notifications', listAdminAnnouncements);
adminRouter.post(
  '/notifications',
  validateBody(adminAnnouncementSchema),
  publishAdminAnnouncement
);

adminRouter.get('/feedback', listAdminFeedback);
adminRouter.patch(
  '/feedback/:id',
  validateBody(adminFeedbackUpdateSchema),
  updateAdminFeedback
);

adminRouter.get('/activity-logs', listAdminActivityLogs);

adminRouter.get('/settings', getAdminSettings);
adminRouter.patch(
  '/settings',
  validateBody(adminSettingsUpdateSchema),
  updateAdminSettings
);
