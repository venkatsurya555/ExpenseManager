import type { SavingsProviderStatusDTO } from '@expensemanager/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { verifyHmacSha256Signature } from '../../utils/crypto.js';

export const JAR_LEGAL_DISCLAIMER =
  'Digital gold offered through Jar is a non-SEBI regulated bullion savings product backed by vaulted gold. Returns are market-linked and not guaranteed. Check partner terms before buying or selling.';

export function isJarConfigured(): boolean {
  return Boolean(env.jarApiKey && env.jarApiSecret && env.jarBaseUrl);
}

export function getJarProviderStatus(): SavingsProviderStatusDTO {
  const configured = isJarConfigured();
  return {
    provider: 'JAR',
    category: 'JAR_GOLD',
    displayName: 'Jar — Digital Gold Savings',
    regulatoryType: 'UNREGULATED_DIGITAL_METAL',
    integrationState: configured ? 'CONNECTED' : 'ONBOARDING_REQUIRED',
    requiresCommercialOnboarding: !configured,
    supportsSell: configured,
    onboardingChecklist: [
      'Complete commercial merchant onboarding with Jar Partner API team',
      'Obtain official Jar Partner API specification and endpoint contract',
      'Configure JAR_API_KEY, JAR_API_SECRET, JAR_BASE_URL, and JAR_WEBHOOK_SECRET on server',
    ],
    requiredEnvVars: [
      'JAR_API_KEY',
      'JAR_API_SECRET',
      'JAR_BASE_URL',
      'JAR_WEBHOOK_SECRET',
    ],
    externalActionUrl: 'https://www.myjar.app/',
    externalActionLabel: 'Open Official Jar App',
    legalDisclaimer: JAR_LEGAL_DISCLAIMER,
    liveQuote: {
      pricePerUnit: 0,
      unitLabel: 'INR / gram',
      purity: '24K 99.5%+ Digital Gold',
      source: 'UNAVAILABLE',
    },
    userConnection: {
      isConnected: configured,
      accountLabel: configured ? 'Jar Merchant API Active' : undefined,
    },
  };
}

export function assertJarConfigured(): void {
  if (!isJarConfigured()) {
    throw new AppError(
      422,
      'PROVIDER_ONBOARDING_REQUIRED',
      'Jar Digital Gold partner API requires commercial onboarding and JAR_API_KEY / JAR_API_SECRET / JAR_BASE_URL configuration. Use the official external Jar link until partner credentials are provisioned.'
    );
  }
}

export function verifyJarWebhook(rawPayload: string, signatureHeader: string): boolean {
  return verifyHmacSha256Signature(rawPayload, signatureHeader, env.jarWebhookSecret);
}
