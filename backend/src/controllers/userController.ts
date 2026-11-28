import type { Request, Response } from 'express';
import { getDataStore } from '../services/dataStore.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMyProfile = asyncHandler(async (req: Request, res: Response) => {
  return sendSuccess(res, req.user);
});

export const updateMyProfile = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const updated = await store.updateUserProfile(req.user!.id, {
      name: req.body.name,
      preferredCurrency: req.body.preferredCurrency,
      monthlyReminderEnabled: req.body.monthlyReminderEnabled,
    });
    if (!updated) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User profile not found');
    }
    return sendSuccess(res, updated);
  }
);
