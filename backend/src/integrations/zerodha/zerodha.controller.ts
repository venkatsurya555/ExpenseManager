import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { getDataStore } from '../../services/dataStore.js';
import { AppError } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  buildZerodhaOAuthLoginUrl,
  exchangeKiteRequestToken,
  getZerodhaProviderStatus,
} from './zerodha.service.js';

const FORBIDDEN_CREDENTIAL_FIELDS = ['password', 'pin', 'otp', 'totp', 'mpin'];

export const getZerodhaStatusHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    const conns = await store.listUserProviderConnections(req.user!.id);
    const zerodhaConn = conns.find((c) => c.provider === 'ZERODHA');
    sendSuccess(res, getZerodhaProviderStatus(zerodhaConn));
  }
);

export const initiateZerodhaOAuthHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const state = crypto.randomBytes(16).toString('hex');
    const loginUrl = buildZerodhaOAuthLoginUrl(state);
    sendSuccess(res, {
      loginUrl,
      state,
      oauthFlow: 'KITE_CONNECT_V3',
      userId: req.user!.id,
    });
  }
);

export const exchangeZerodhaCallbackHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    for (const forbidden of FORBIDDEN_CREDENTIAL_FIELDS) {
      if (forbidden in body) {
        throw new AppError(
          400,
          'BROKER_CREDENTIAL_FORBIDDEN',
          `Security policy: broker ${forbidden.toUpperCase()} credentials are never accepted or stored. Use official Kite Connect OAuth request_token only.`
        );
      }
    }

    const requestToken = String(body.requestToken || '').trim();
    if (!requestToken) {
      throw new AppError(
        400,
        'MISSING_REQUEST_TOKEN',
        'Official Kite Connect OAuth requestToken is required'
      );
    }

    const exchanged = await exchangeKiteRequestToken(requestToken);
    const store = getDataStore();
    const saved = await store.upsertProviderConnection({
      userId: req.user!.id,
      provider: 'ZERODHA',
      isConnected: true,
      accountLabel: exchanged.accountLabel,
      encryptedAccessToken: exchanged.encryptedAccessToken,
    });

    await store.createActivityLog({
      adminId: req.user!.id,
      adminName: req.user!.name,
      action: 'BROKER_CONNECTED',
      targetType: 'SAVINGS',
      targetId: saved.id,
      details: `Connected Zerodha Kite account (${exchanged.accountLabel}) via official OAuth`,
    });

    sendSuccess(res, {
      isConnected: saved.isConnected,
      accountLabel: saved.accountLabel,
      connectedAt: saved.connectedAt,
    });
  }
);

export const disconnectZerodhaHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const store = getDataStore();
    await store.upsertProviderConnection({
      userId: req.user!.id,
      provider: 'ZERODHA',
      isConnected: false,
      accountLabel: undefined,
      encryptedAccessToken: undefined,
    });

    await store.createActivityLog({
      adminId: req.user!.id,
      adminName: req.user!.name,
      action: 'BROKER_DISCONNECTED',
      targetType: 'SAVINGS',
      details: 'Disconnected Zerodha Kite OAuth session token',
    });

    sendSuccess(res, { isConnected: false });
  }
);
