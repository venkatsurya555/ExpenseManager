import { USER_ROLES, USER_STATUSES } from '@expensemanager/shared';
import type { Request, Response } from 'express';
import { getDataStore } from '../services/dataStore.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const registerUser = asyncHandler(async (req: Request, res: Response) => {
  const token = req.authToken!;
  const store = getDataStore();

  const existing = await store.findUserByFirebaseUid(token.uid);
  if (existing) {
    return sendSuccess(res, existing, 200);
  }

  // Strictly enforce USER role regardless of any client payload
  const created = await store.createUser({
    firebaseUid: token.uid,
    name: req.body.name || token.name || token.email.split('@')[0] || 'User',
    email: token.email,
    preferredCurrency: req.body.preferredCurrency ?? 'INR',
    role: USER_ROLES.USER,
  });

  return sendSuccess(res, created, 201);
});

export const verifyLogin = asyncHandler(async (req: Request, res: Response) => {
  const token = req.authToken!;
  const store = getDataStore();

  const user = await store.findUserByFirebaseUid(token.uid);
  if (!user) {
    throw new AppError(
      404,
      'USER_NOT_FOUND',
      'User record does not exist. Please register first.'
    );
  }

  if (user.status !== USER_STATUSES.ACTIVE) {
    throw new AppError(
      403,
      'ACCOUNT_RESTRICTED',
      `Your account is ${user.status.toLowerCase()}.`
    );
  }

  await store.updateUserProfile(user.id, {
    lastLoginAt: new Date().toISOString(),
  });

  return sendSuccess(res, user);
});
