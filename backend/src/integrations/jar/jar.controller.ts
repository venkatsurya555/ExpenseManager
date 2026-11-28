import { savingsWebhookVerificationSchema } from '@expensemanager/shared';
import type { Request, Response } from 'express';
import { getDataStore } from '../../services/dataStore.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getJarProviderStatus, verifyJarWebhook } from './jar.service.js';

export const getJarStatusHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    sendSuccess(res, getJarProviderStatus());
  }
);

export const handleJarWebhook = asyncHandler(
  async (req: Request, res: Response) => {
    const signature = String(req.headers['x-jar-signature'] || '');
    const rawBody = JSON.stringify(req.body ?? {});
    if (!verifyJarWebhook(rawBody, signature)) {
      throw new AppError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Invalid Jar webhook signature');
    }

    const parsed = savingsWebhookVerificationSchema.parse(req.body);
    const store = getDataStore();
    const existing = await store.findSavingsTransactionByProviderRef(
      'JAR',
      parsed.providerReferenceId
    );
    if (!existing) {
      throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Matching Jar transaction not found');
    }

    const updated = await store.updateSavingsTransactionStatus(existing.id, {
      status: parsed.status,
      assetQuantity: parsed.assetQuantity,
      pricePerUnit: parsed.pricePerUnit,
      statusReason: parsed.statusReason,
    });

    await store.createActivityLog({
      adminId: existing.userId,
      adminName: 'Jar Webhook Verifier',
      action: 'SAVINGS_TX_VERIFIED',
      targetType: 'SAVINGS',
      targetId: existing.id,
      details: `Jar webhook transitioned transaction ${existing.providerReferenceId} to ${parsed.status}`,
    });

    sendSuccess(res, updated);
  }
);
