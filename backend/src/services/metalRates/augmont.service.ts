import type { ProviderFeedHealthDTO } from '@expensemanager/shared';
import { z } from 'zod';
import { env } from '../../config/env.js';
import type { ValidatedMetalRateInput } from './ibja.service.js';

export const AUGMONT_BUSINESS_URL = 'https://business.augmont.com/';
export const STANDARD_BULLION_GST_PERCENT = 3;

const rawAugmontRateSchema = z.object({
  metalType: z.enum(['GOLD', 'SILVER']),
  purity: z.enum(['999', '916', '750', '585']),
  rateType: z.enum(['BUY', 'SELL']),
  price: z.number().finite().positive().max(10_000_000),
  unit: z.enum(['GRAM', 'KG']),
  publishedAt: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Invalid timestamp'),
});

export function isAugmontRateFeedConfigured(): boolean {
  return Boolean(
    (process.env.AUGMONT_API_KEY || env.augmontApiKey) &&
      (process.env.AUGMONT_API_SECRET || env.augmontApiSecret) &&
      (process.env.AUGMONT_BASE_URL || env.augmontBaseUrl)
  );
}

export function validateAugmontRateItems(
  rawItems: unknown[],
  fetchedAt = new Date().toISOString()
): ValidatedMetalRateInput[] {
  const valid: ValidatedMetalRateInput[] = [];
  for (const raw of rawItems) {
    const parsed = rawAugmontRateSchema.safeParse(raw);
    if (!parsed.success) continue;
    const item = parsed.data;
    if (item.metalType === 'SILVER' && item.purity !== '999') continue;

    valid.push({
      metalType: item.metalType,
      purity: item.purity,
      price: Math.round(item.price * 100) / 100,
      currency: 'INR',
      unit: item.unit,
      source: 'AUGMONT',
      rateType: item.rateType,
      publishedAt: new Date(item.publishedAt).toISOString(),
      fetchedAt,
    });
  }
  return valid;
}

export async function fetchAuthorizedAugmontRates(): Promise<{
  ok: boolean;
  rates: ValidatedMetalRateInput[];
  error?: string;
}> {
  const apiKey = process.env.AUGMONT_API_KEY || env.augmontApiKey;
  const apiSecret = process.env.AUGMONT_API_SECRET || env.augmontApiSecret;
  const baseUrl = (process.env.AUGMONT_BASE_URL || env.augmontBaseUrl).trim();

  if (!apiKey || !apiSecret || !baseUrl) {
    return {
      ok: false,
      rates: [],
      error:
        'Augmont commercial KYB credentials (AUGMONT_API_KEY, AUGMONT_API_SECRET, AUGMONT_BASE_URL) not configured.',
    };
  }

  try {
    const res = await fetch(baseUrl, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return {
        ok: false,
        rates: [],
        error: `Augmont API returned HTTP ${res.status}`,
      };
    }

    const json = (await res.json()) as { data?: unknown[]; rates?: unknown[] };
    const candidates = Array.isArray(json.rates)
      ? json.rates
      : Array.isArray(json.data)
        ? json.data
        : [];
    const validated = validateAugmontRateItems(candidates);
    if (validated.length === 0) {
      return {
        ok: false,
        rates: [],
        error: 'Augmont API response failed schema validation',
      };
    }
    return { ok: true, rates: validated };
  } catch (err) {
    return {
      ok: false,
      rates: [],
      error: err instanceof Error ? err.message : 'Failed to reach Augmont API',
    };
  }
}

export function buildAugmontFeedHealth(meta: {
  lastFetchAttemptAt?: string;
  lastSuccessfulFetchAt?: string;
  lastError?: string;
  isStale: boolean;
}): ProviderFeedHealthDTO {
  const configured = isAugmontRateFeedConfigured();
  return {
    source: 'AUGMONT',
    displayName: 'Augmont Bullion Live Buy & Sell-Back',
    configured,
    status: !configured
      ? 'ONBOARDING_REQUIRED'
      : meta.lastError && meta.isStale
        ? 'DEGRADED'
        : 'ACTIVE',
    lastFetchAttemptAt: meta.lastFetchAttemptAt,
    lastSuccessfulFetchAt: meta.lastSuccessfulFetchAt,
    lastError: meta.lastError,
    isStale: meta.isStale,
    scheduleDescription:
      'Refreshed within partner API cache policy (never polled per page load)',
    documentationUrl: AUGMONT_BUSINESS_URL,
    requiredEnvVars: [
      'AUGMONT_API_KEY',
      'AUGMONT_API_SECRET',
      'AUGMONT_BASE_URL',
    ],
  };
}
