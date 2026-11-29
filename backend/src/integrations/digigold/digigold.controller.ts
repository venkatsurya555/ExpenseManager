import { savingsWebhookVerificationSchema } from '@expensemanager/shared';
import type { Request, Response } from 'express';
import { getDataStore } from '../../services/dataStore.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  getDigiGoldIntegrationStatus,
  verifyDigiGoldWebhook,
} from './digigold.service.js';

export const getDigiGoldStatusHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const status = await getDigiGoldIntegrationStatus();
    return sendSuccess(res, status);
  }
);

export const handleDigiGoldWebhook = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const signature = String(req.headers['x-digigold-signature'] || '');
    const rawBody = JSON.stringify(req.body ?? {});

    if (!verifyDigiGoldWebhook(rawBody, signature)) {
      await store.createActivityLog({
        adminId: 'system',
        adminName: 'DigiGold Webhook',
        action: 'DIGIGOLD_WEBHOOK_FAILED',
        targetType: 'SAVINGS',
        details: 'Rejected DigiGold webhook due to invalid or unconfigured HMAC signature',
      });
      throw new AppError(
        401,
        'INVALID_WEBHOOK_SIGNATURE',
        'Invalid DigiGold webhook signature'
      );
    }

    const parsed = savingsWebhookVerificationSchema.parse(req.body);
    const existing = await store.findSavingsTransactionByProviderRef(
      'DIGIGOLD',
      parsed.providerReferenceId
    );

    if (!existing) {
      await store.createActivityLog({
        adminId: 'system',
        adminName: 'DigiGold Webhook',
        action: 'DIGIGOLD_WEBHOOK_FAILED',
        targetType: 'SAVINGS',
        targetId: parsed.providerReferenceId,
        details: `No matching DigiGold transaction for reference ${parsed.providerReferenceId}`,
      });
      throw new AppError(
        404,
        'TRANSACTION_NOT_FOUND',
        'Matching DigiGold transaction not found'
      );
    }

    const updated = await store.updateSavingsTransactionStatus(existing.id, {
      status: parsed.status,
      assetQuantity: parsed.assetQuantity,
      pricePerUnit: parsed.pricePerUnit,
      statusReason: parsed.statusReason,
    });

    return sendSuccess(res, updated);
  }
);
