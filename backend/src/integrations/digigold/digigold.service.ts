import type {
  DigiGoldIntegrationStatusDTO,
  PreciousMetalRateDTO,
} from '@expensemanager/shared';
import { env } from '../../config/env.js';
import { getDataStore } from '../../services/dataStore.js';
import { AppError } from '../../utils/AppError.js';
import { verifyHmacSha256Signature } from '../../utils/crypto.js';

export const DIGIGOLD_MAIN_URL = 'https://www.digigold.com';
export const DIGIGOLD_BUY_GOLD_URL = 'https://www.digigold.com/buygold';
export const DIGIGOLD_BUY_SILVER_URL = 'https://www.digigold.com/buysilver';
export const DIGIGOLD_SIP_URL = 'https://www.digigold.com/sip';
export const DIGIGOLD_JEWELLERS_PROGRAM_URL =
  'https://www.digigold.com/jewellers-program';

export const DIGIGOLD_DISCLAIMER =
  'DigiGold API execution requires an approved merchant partner agreement and official credentials. Without partner credentials, Buy Gold, Buy Silver, and SIP actions safely open DigiGold’s official platform in a new tab. No simulated purchases are ever executed.';

export function isDigiGoldConfigured(): boolean {
  return Boolean(
    env.digigoldApiKey && env.digigoldApiSecret && env.digigoldBaseUrl
  );
}

export async function getDigiGoldIntegrationStatus(): Promise<DigiGoldIntegrationStatusDTO> {
  const configured = isDigiGoldConfigured();
  const store = getDataStore();
  const latestRates = await store.getLatestMetalRates();

  // Only surface authenticated backend rate snapshots if present; never fabricate prices
  const goldQuote: PreciousMetalRateDTO | null =
    latestRates.find(
      (r) =>
        r.metalType === 'GOLD' &&
        r.purity === '999' &&
        r.unit === 'GRAM' &&
        (r.source === 'DIGIGOLD' || r.source === 'IBJA' || r.source === 'AUGMONT')
    ) ?? null;

  const silverQuote: PreciousMetalRateDTO | null =
    latestRates.find(
      (r) =>
        r.metalType === 'SILVER' &&
        r.purity === '999' &&
        r.unit === 'GRAM' &&
        (r.source === 'DIGIGOLD' || r.source === 'IBJA' || r.source === 'AUGMONT')
    ) ?? null;

  return {
    provider: 'DIGIGOLD',
    configured,
    status: configured ? 'ACTIVE' : 'ONBOARDING_REQUIRED',
    buyGoldUrl: DIGIGOLD_BUY_GOLD_URL,
    buySilverUrl: DIGIGOLD_BUY_SILVER_URL,
    sipUrl: DIGIGOLD_SIP_URL,
    mainUrl: DIGIGOLD_MAIN_URL,
    jewellersProgramUrl: DIGIGOLD_JEWELLERS_PROGRAM_URL,
    goldQuote,
    silverQuote,
    taxPercent: configured ? 3 : null,
    lastUpdatedAt:
      goldQuote?.fetchedAt ?? silverQuote?.fetchedAt ?? null,
    onboardingChecklist: [
      'Apply via DigiGold Jewellers / Partner Program (https://www.digigold.com/jewellers-program) and complete commercial KYB onboarding',
      'Obtain official DigiGold Partner API documentation and sandbox/production credentials',
      'Set DIGIGOLD_API_KEY, DIGIGOLD_API_SECRET, DIGIGOLD_BASE_URL, and DIGIGOLD_WEBHOOK_SECRET on the backend server',
    ],
    requiredEnvVars: [
      'DIGIGOLD_API_KEY',
      'DIGIGOLD_API_SECRET',
      'DIGIGOLD_BASE_URL',
      'DIGIGOLD_WEBHOOK_SECRET',
    ],
    disclaimer: DIGIGOLD_DISCLAIMER,
  };
}

export function assertDigiGoldConfigured(): void {
  if (!isDigiGoldConfigured()) {
    throw new AppError(
      422,
      'PROVIDER_ONBOARDING_REQUIRED',
      'DigiGold partner API requires commercial onboarding and DIGIGOLD_API_KEY / DIGIGOLD_API_SECRET / DIGIGOLD_BASE_URL before executing server-side orders.'
    );
  }
}

export function verifyDigiGoldWebhook(
  rawPayload: string,
  signatureHeader: string
): boolean {
  if (!env.digigoldWebhookSecret) {
    return false;
  }
  return verifyHmacSha256Signature(
    rawPayload,
    signatureHeader,
    env.digigoldWebhookSecret
  );
}
