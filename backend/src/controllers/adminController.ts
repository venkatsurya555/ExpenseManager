import type { CurrencyCode, FeedbackStatus, UserStatus } from '@expensemanager/shared';
import type { Request, Response } from 'express';
import { syncFirebaseUserDisabledState } from '../config/firebase.js';
import {
  getAdminOverviewCharts,
  getPlatformAggregatedAnalytics,
} from '../services/analyticsService.js';
import { getDataStore, type ActivityLogRecord } from '../services/dataStore.js';
import { AppError } from '../utils/AppError.js';
import {
  buildPaginationMeta,
  parsePagination,
  sendSuccess,
} from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export const getAdminOverview = asyncHandler(
  async (_req: Request, res: Response) => {
    const store = getDataStore();
    const [userCounts, aggregated, charts, recentUsers, recentLogs] =
      await Promise.all([
        store.countUsers(),
        getPlatformAggregatedAnalytics(),
        getAdminOverviewCharts(),
        store.listUsers({ skip: 0, limit: 5 }),
        store.listActivityLogs({ skip: 0, limit: 5 }),
      ]);

    return sendSuccess(res, {
      users: userCounts,
      totalTransactions: aggregated.totalTransactions,
      volumeByCurrency: aggregated.volumeByCurrency,
      userGrowth: charts.userGrowth,
      dailyTransactions: charts.dailyTransactions,
      recentRegistrations: recentUsers.items,
      recentActivities: recentLogs.items,
    });
  }
);

export const listAdminUsers = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const { page, limit, skip } = parsePagination(req.query);
    const { items, total } = await store.listUsers({
      search: req.query.search as string | undefined,
      status: req.query.status as UserStatus | undefined,
      skip,
      limit,
    });

    const enriched = await Promise.all(
      items.map(async (u) => ({
        ...u,
        transactionCount: await store.countUserExpenses(u.id),
      }))
    );

    return sendSuccess(
      res,
      enriched,
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

export const getAdminUserDetail = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const user = await store.findUserById(String(req.params.id));
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }
    const transactionCount = await store.countUserExpenses(user.id);
    // Privacy-respecting: never returns individual expense line items
    return sendSuccess(res, { ...user, transactionCount });
  }
);

export const updateAdminUserStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const targetId = String(req.params.id);
    if (targetId === req.user!.id) {
      throw new AppError(
        400,
        'SELF_STATUS_CHANGE_FORBIDDEN',
        'Administrators cannot suspend or deactivate their own account'
      );
    }

    const existing = await store.findUserById(targetId);
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    const updated = await store.updateUserProfile(targetId, {
      status: req.body.status,
    });

    await syncFirebaseUserDisabledState(
      existing.firebaseUid,
      req.body.status !== 'ACTIVE'
    );

    await store.createActivityLog({
      adminId: req.user!.id,
      adminName: req.user!.name,
      action: `USER_${String(req.body.status)}`,
      targetType: 'USER',
      targetId,
      details: `Updated ${existing.email} status from ${existing.status} to ${req.body.status}${req.body.reason ? ` (${req.body.reason})` : ''}`,
    });

    return sendSuccess(res, updated);
  }
);

export const getAdminPlatformAnalytics = asyncHandler(
  async (req: Request, res: Response) => {
    const currency = req.query.currency as CurrencyCode | undefined;
    const data = await getPlatformAggregatedAnalytics(currency);
    return sendSuccess(res, data);
  }
);

export const listAdminCategories = asyncHandler(
  async (_req: Request, res: Response) => {
    const store = getDataStore();
    const items = await store.listAllDefaultCategories();
    return sendSuccess(res, items);
  }
);

export const createAdminCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const created = await store.createCategory({
      name: req.body.name,
      slug: slugify(req.body.name),
      icon: req.body.icon,
      color: req.body.color,
      isDefault: true,
      userId: null,
    });

    await store.createActivityLog({
      adminId: req.user!.id,
      adminName: req.user!.name,
      action: 'CATEGORY_CREATED',
      targetType: 'CATEGORY',
      targetId: created.id,
      details: `Created global category "${created.name}"`,
    });

    return sendSuccess(res, created, 201);
  }
);

export const updateAdminCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const id = String(req.params.id);
    const existing = await store.findCategoryById(id);
    if (!existing || existing.userId !== null) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Global category not found');
    }

    const updated = await store.updateCategory(id, {
      ...(req.body.name
        ? { name: req.body.name, slug: slugify(req.body.name) }
        : {}),
      ...(req.body.icon ? { icon: req.body.icon } : {}),
      ...(req.body.color ? { color: req.body.color } : {}),
      ...(req.body.isActive !== undefined
        ? { isActive: req.body.isActive }
        : {}),
    });

    await store.createActivityLog({
      adminId: req.user!.id,
      adminName: req.user!.name,
      action: 'CATEGORY_MODIFIED',
      targetType: 'CATEGORY',
      targetId: id,
      details: `Updated global category "${existing.name}"`,
    });

    return sendSuccess(res, updated);
  }
);

export const listAdminAnnouncements = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const { page, limit, skip } = parsePagination(req.query);
    const { items, total } = await store.listBroadcastAnnouncements({
      skip,
      limit,
    });
    return sendSuccess(res, items, 200, buildPaginationMeta(page, limit, total));
  }
);

export const publishAdminAnnouncement = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const created = await store.createNotification({
      recipientId: null,
      type: req.body.type,
      title: req.body.title,
      message: req.body.message,
      createdBy: req.user!.id,
    });

    await store.createActivityLog({
      adminId: req.user!.id,
      adminName: req.user!.name,
      action: 'ANNOUNCEMENT_PUBLISHED',
      targetType: 'NOTIFICATION',
      targetId: created.id,
      details: `Published ${req.body.type}: "${created.title}"`,
    });

    return sendSuccess(res, created, 201);
  }
);

export const listAdminFeedback = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const { page, limit, skip } = parsePagination(req.query);
    const { items, total } = await store.listAllFeedback({
      status: req.query.status as FeedbackStatus | undefined,
      skip,
      limit,
    });

    const uniqueUserIds = Array.from(new Set(items.map((f) => f.userId)));
    const userPairs = await Promise.all(
      uniqueUserIds.map(async (uid) => [uid, await store.findUserById(uid)] as const)
    );
    const userMap = new Map(userPairs);

    const enriched = items.map((f) => {
      const owner = userMap.get(f.userId);
      return {
        ...f,
        userName: owner?.name ?? 'User',
        userEmail: owner?.email ?? '',
      };
    });

    return sendSuccess(
      res,
      enriched,
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

export const updateAdminFeedback = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const id = String(req.params.id);
    const updated = await store.updateFeedback(id, {
      status: req.body.status,
      adminNote: req.body.adminNote,
      resolvedBy: req.user!.id,
    });
    if (!updated) {
      throw new AppError(404, 'FEEDBACK_NOT_FOUND', 'Feedback item not found');
    }

    await store.createActivityLog({
      adminId: req.user!.id,
      adminName: req.user!.name,
      action: 'FEEDBACK_UPDATED',
      targetType: 'FEEDBACK',
      targetId: id,
      details: `Updated feedback ticket status to ${req.body.status}`,
    });

    return sendSuccess(res, updated);
  }
);

export const listAdminActivityLogs = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const { page, limit, skip } = parsePagination(req.query);
    const { items, total } = await store.listActivityLogs({
      targetType: req.query.targetType as
        | ActivityLogRecord['targetType']
        | undefined,
      skip,
      limit,
    });
    return sendSuccess(res, items, 200, buildPaginationMeta(page, limit, total));
  }
);

export const getAdminSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const settings = await store.getAdminSettings();
    return sendSuccess(res, {
      admin: req.user,
      securitySettings: settings,
    });
  }
);

export const updateAdminSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    if (req.body.name) {
      await store.updateUserProfile(req.user!.id, { name: req.body.name });
    }
    const settings = await store.updateAdminSettings({
      ...(req.body.enforceStrongSessionTimeout !== undefined
        ? { enforceStrongSessionTimeout: req.body.enforceStrongSessionTimeout }
        : {}),
      ...(req.body.auditAllCategoryChanges !== undefined
        ? { auditAllCategoryChanges: req.body.auditAllCategoryChanges }
        : {}),
    });

    await store.createActivityLog({
      adminId: req.user!.id,
      adminName: req.user!.name,
      action: 'SETTINGS_MODIFIED',
      targetType: 'SYSTEM',
      details: 'Updated administrator settings or security policies',
    });

    const refreshedAdmin = await store.findUserById(req.user!.id);
    return sendSuccess(res, {
      admin: refreshedAdmin,
      securitySettings: settings,
    });
  }
);
