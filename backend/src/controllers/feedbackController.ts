import type { Request, Response } from 'express';
import { getDataStore } from '../services/dataStore.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const submitFeedback = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const created = await store.createFeedback({
      userId: req.user!.id,
      type: req.body.type,
      subject: req.body.subject,
      message: req.body.message,
    });
    return sendSuccess(res, created, 201);
  }
);

export const getMyFeedback = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const items = await store.listUserFeedback(req.user!.id);
    return sendSuccess(res, items);
  }
);
