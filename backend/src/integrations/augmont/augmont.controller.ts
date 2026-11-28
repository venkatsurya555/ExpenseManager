import { savingsWebhookVerificationSchema } from '@expensemanager/shared';
import type { Request, Response } from 'express';
import { getDataStore } from '../../services/dataStore.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  getAugmontGoldProviderStatus,
  getAugmontSilverProviderStatus,
  verifyAugmontWebhook,
} from './augmont.service.js';

export const getAugmontStatusHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    sendSuccess(res, {
      gold: getAugmontGoldProviderStatus(),
      silver: getAugmontSilverProviderStatus(),
    });
  }
);

export const handleAugmontWebhook = asyncHandler(
  async (req: Request, res: Response) => {
    const signature = String(req.headers['x-augmont-signature'] || '');
    const rawBody = JSON.stringify(req.body ?? {});
    if (!verifyAugmontWebhook(rawBody, signature)) {
      throw new AppError(
        401,
        'INVALID_WEBHOOK_SIGNATURE',
        'Invalid Augmont webhook signature'
      );
    }

    const parsed = savingsWebhookVerificationSchema.parse(req.body);
    const store = getDataStore();
    const existing =
      (await store.findSavingsTransactionByProviderRef(
        'AUGMONT_GOLD',
        parsed.providerReferenceId
      )) ??
      (await store.findSavingsTransactionByProviderRef(
        'AUGMONT_SILVER',
        parsed.providerReferenceId
      ));

    if (!existing) {
      throw new AppError(
        404,
        'TRANSACTION_NOT_FOUND',
        'Matching Augmont transaction not found'
      );
    }

    const updated = await store.updateSavingsTransactionStatus(existing.id, {
      status: parsed.status,
      assetQuantity: parsed.assetQuantity,
      pricePerUnit: parsed.pricePerUnit,
      statusReason: parsed.statusReason,
    });

    await store.createActivityLog({
      adminId: existing.userId,
      adminName: 'Augmont Webhook Verifier',
      action: 'SAVINGS_TX_VERIFIED',
      targetType: 'SAVINGS',
      targetId: existing.id,
      details: `Augmont webhook transitioned transaction ${existing.providerReferenceId} to ${parsed.status}`,
    });

    sendSuccess(res, updated);
  }
);
