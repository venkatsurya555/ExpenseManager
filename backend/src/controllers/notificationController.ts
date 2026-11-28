import type { Request, Response } from 'express';
import { ensureMonthlyBudgetReminder } from '../services/budgetAlertService.js';
import { getDataStore } from '../services/dataStore.js';
import { AppError } from '../utils/AppError.js';
import {
  buildPaginationMeta,
  parsePagination,
  sendSuccess,
} from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getNotifications = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const userId = req.user!.id;
    const now = new Date();
    await ensureMonthlyBudgetReminder(
      req.user!,
      now.getUTCMonth() + 1,
      now.getUTCFullYear()
    );

    const { page, limit, skip } = parsePagination(req.query);
    const { items, total, unreadCount } = await store.listUserNotifications(
      userId,
      { skip, limit }
    );

    const formatted = items.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      isRead: n.readByUserIds.includes(userId),
      createdAt: n.createdAt,
    }));

    return sendSuccess(
      res,
      { items: formatted, unreadCount },
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

export const markNotificationAsRead = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const updated = await store.markNotificationRead(
      req.user!.id,
      String(req.params.id)
    );
    if (!updated) {
      throw new AppError(
        404,
        'NOTIFICATION_NOT_FOUND',
        'Notification not found'
      );
    }
    return sendSuccess(res, { id: updated.id, isRead: true });
  }
);

export const markAllNotificationsAsRead = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const updatedCount = await store.markAllNotificationsRead(req.user!.id);
    return sendSuccess(res, { updatedCount });
  }
);
