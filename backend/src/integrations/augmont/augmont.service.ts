import type { SavingsProviderStatusDTO } from '@expensemanager/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { verifyHmacSha256Signature } from '../../utils/crypto.js';

export const BULLION_LEGAL_DISCLAIMER =
  '24K Gold and Fine Silver spot holdings through bullion partners are regulated under bullion trade guidelines and differ from SEBI-regulated equity securities. Bullion prices fluctuate continuously; returns are never guaranteed.';

export function isAugmontConfigured(): boolean {
  return Boolean(env.augmontApiKey && env.augmontApiSecret && env.augmontBaseUrl);
}

export function getAugmontGoldProviderStatus(): SavingsProviderStatusDTO {
  const configured = isAugmontConfigured();
  return {
    provider: 'AUGMONT_GOLD',
    category: 'GOLD',
    displayName: 'Augmont — 24K Digital Gold',
    regulatoryType: 'UNREGULATED_DIGITAL_METAL',
    integrationState: configured ? 'CONNECTED' : 'ONBOARDING_REQUIRED',
    requiresCommercialOnboarding: !configured,
    supportsSell: configured,
    onboardingChecklist: [
      'Register business entity with Augmont Bullion Partner Program (KYB + merchant agreement)',
      'Obtain approved merchant API credentials & official endpoint specification',
      'Configure AUGMONT_API_KEY, AUGMONT_API_SECRET, AUGMONT_BASE_URL, and AUGMONT_WEBHOOK_SECRET on server',
    ],
    requiredEnvVars: [
      'AUGMONT_API_KEY',
      'AUGMONT_API_SECRET',
      'AUGMONT_BASE_URL',
      'AUGMONT_WEBHOOK_SECRET',
    ],
    externalActionUrl: 'https://www.augmont.com/',
    externalActionLabel: 'Augmont Merchant Onboarding Info',
    legalDisclaimer: BULLION_LEGAL_DISCLAIMER,
    liveQuote: {
      pricePerUnit: 0,
      unitLabel: 'INR / gram',
      purity: '24K 999 Purity Gold',
      source: 'UNAVAILABLE',
    },
    userConnection: {
      isConnected: configured,
      accountLabel: configured ? 'Augmont Gold API Active' : undefined,
    },
  };
}

export function getAugmontSilverProviderStatus(): SavingsProviderStatusDTO {
  const configured = isAugmontConfigured();
  return {
    provider: 'AUGMONT_SILVER',
    category: 'SILVER',
    displayName: 'Augmont — 999 Fine Silver',
    regulatoryType: 'UNREGULATED_DIGITAL_METAL',
    integrationState: configured ? 'CONNECTED' : 'ONBOARDING_REQUIRED',
    requiresCommercialOnboarding: !configured,
    supportsSell: configured,
    onboardingChecklist: [
      'Enable Silver bullion SKU on onboarded Augmont Partner account',
      'Verify live bullion rate-lock & sell-back settlement SLA',
      'Configure AUGMONT_API_KEY, AUGMONT_API_SECRET, AUGMONT_BASE_URL, and AUGMONT_WEBHOOK_SECRET on server',
    ],
    requiredEnvVars: [
      'AUGMONT_API_KEY',
      'AUGMONT_API_SECRET',
      'AUGMONT_BASE_URL',
      'AUGMONT_WEBHOOK_SECRET',
    ],
    externalActionUrl: 'https://www.augmont.com/',
    externalActionLabel: 'Augmont Silver Partner Info',
    legalDisclaimer: BULLION_LEGAL_DISCLAIMER,
    liveQuote: {
      pricePerUnit: 0,
      unitLabel: 'INR / gram',
      purity: '999 Fine Silver',
      source: 'UNAVAILABLE',
    },
    userConnection: {
      isConnected: configured,
      accountLabel: configured ? 'Augmont Silver API Active' : undefined,
    },
  };
}

export function assertAugmontConfigured(): void {
  if (!isAugmontConfigured()) {
    throw new AppError(
      422,
      'PROVIDER_ONBOARDING_REQUIRED',
      'Augmont bullion partner API requires commercial KYB onboarding and AUGMONT_API_KEY / AUGMONT_API_SECRET / AUGMONT_BASE_URL configuration before executing live gold or silver orders.'
    );
  }
}

export function verifyAugmontWebhook(
  rawPayload: string,
  signatureHeader: string
): boolean {
  return verifyHmacSha256Signature(
    rawPayload,
    signatureHeader,
    env.augmontWebhookSecret
  );
}
