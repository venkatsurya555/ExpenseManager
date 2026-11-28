import type { SavingsProviderStatusDTO } from '@expensemanager/shared';
import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import type { ProviderConnectionRecord } from '../../services/dataStore.js';
import { AppError } from '../../utils/AppError.js';
import { encryptSensitiveToken } from '../../utils/crypto.js';

export const ZERODHA_LEGAL_DISCLAIMER =
  'Equity and ETF investments via SEBI-registered brokers (Zerodha Kite Connect) are subject to market risks. ExpenseManager never stores your broker password, OTP, or TOTP secrets and does not offer investment advice.';

export function isZerodhaConfigured(): boolean {
  return Boolean(
    env.zerodhaApiKey && env.zerodhaApiSecret && env.zerodhaRedirectUrl
  );
}

export function getZerodhaProviderStatus(
  connection?: ProviderConnectionRecord
): SavingsProviderStatusDTO {
  const configured = isZerodhaConfigured();
  const isConnected = Boolean(configured && connection?.isConnected);
  return {
    provider: 'ZERODHA',
    category: 'STOCKS',
    displayName: 'Stocks & ETFs — Zerodha Kite Connect',
    regulatoryType: 'SEBI_REGULATED_BROKER',
    integrationState: !configured
      ? 'ONBOARDING_REQUIRED'
      : isConnected
        ? 'CONNECTED'
        : 'DISCONNECTED',
    requiresCommercialOnboarding: !configured,
    supportsSell: isConnected,
    onboardingChecklist: [
      'Register Kite Connect developer/partner app at developers.kite.trade',
      'Configure ZERODHA_API_KEY, ZERODHA_API_SECRET, and ZERODHA_REDIRECT_URL on server',
      'Authenticate user exclusively via official Kite Connect OAuth login flow (no passwords/OTP/TOTP stored)',
    ],
    requiredEnvVars: [
      'ZERODHA_API_KEY',
      'ZERODHA_API_SECRET',
      'ZERODHA_REDIRECT_URL',
    ],
    externalActionUrl: 'https://kite.trade/docs/connect/v3/',
    externalActionLabel: 'Kite Connect Official Docs',
    legalDisclaimer: ZERODHA_LEGAL_DISCLAIMER,
    liveQuote: {
      pricePerUnit: 0,
      unitLabel: 'INR / portfolio value',
      source: 'UNAVAILABLE',
    },
    userConnection: {
      isConnected,
      accountLabel: connection?.accountLabel,
      connectedAt: connection?.connectedAt,
    },
  };
}

export function buildZerodhaOAuthLoginUrl(stateToken: string): string {
  if (!isZerodhaConfigured()) {
    throw new AppError(
      422,
      'PROVIDER_ONBOARDING_REQUIRED',
      'Zerodha Kite Connect requires ZERODHA_API_KEY, ZERODHA_API_SECRET, and ZERODHA_REDIRECT_URL configured on the backend server.'
    );
  }
  const params = new URLSearchParams({
    v: '3',
    api_key: env.zerodhaApiKey,
    redirect_params: `state=${encodeURIComponent(stateToken)}`,
  });
  return `https://kite.zerodha.com/connect/login?${params.toString()}`;
}

export function computeKiteChecksum(requestToken: string): string {
  return crypto
    .createHash('sha256')
    .update(`${env.zerodhaApiKey}${requestToken}${env.zerodhaApiSecret}`)
    .digest('hex');
}

export async function exchangeKiteRequestToken(requestToken: string): Promise<{
  encryptedAccessToken: string;
  accountLabel: string;
}> {
  if (!isZerodhaConfigured()) {
    throw new AppError(
      422,
      'PROVIDER_ONBOARDING_REQUIRED',
      'Zerodha Kite Connect API keys are not configured on the backend.'
    );
  }

  const checksum = computeKiteChecksum(requestToken);
  const body = new URLSearchParams({
    api_key: env.zerodhaApiKey,
    request_token: requestToken,
    checksum,
  });

  const response = await fetch('https://api.kite.trade/session/token', {
    method: 'POST',
    headers: {
      'X-Kite-Version': '3',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    status?: string;
    message?: string;
    data?: { access_token?: string; user_id?: string; user_name?: string };
  };

  if (!response.ok || !payload.data?.access_token) {
    throw new AppError(
      502,
      'BROKER_OAUTH_FAILED',
      payload.message || 'Failed to exchange Kite Connect request_token for session'
    );
  }

  const label = payload.data.user_id
    ? `${payload.data.user_name ?? 'Kite User'} (${payload.data.user_id})`
    : 'Zerodha Kite Account';

  return {
    encryptedAccessToken: encryptSensitiveToken(payload.data.access_token),
    accountLabel: label,
  };
}

export function assertZerodhaReadyForOrder(
  connection?: ProviderConnectionRecord
): void {
  if (!isZerodhaConfigured()) {
    throw new AppError(
      422,
      'PROVIDER_ONBOARDING_REQUIRED',
      'Zerodha Kite Connect requires partner API credentials (ZERODHA_API_KEY, ZERODHA_API_SECRET, ZERODHA_REDIRECT_URL) before connecting accounts or placing orders.'
    );
  }
  if (!connection?.isConnected) {
    throw new AppError(
      412,
      'BROKER_NOT_CONNECTED',
      'Please authenticate your Zerodha account via Kite Connect OAuth before placing a stock order.'
    );
  }
}
