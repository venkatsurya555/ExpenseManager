import type {
  MetalPurity,
  MetalRateUnit,
  MetalType,
  ProviderFeedHealthDTO,
} from '@expensemanager/shared';
import { z } from 'zod';
import { env } from '../../config/env.js';

export const IBJA_DOCS_URL = 'https://www.indiagoldratesapi.com/Documentation.aspx';
export const DEFAULT_IBJA_BASE_URL = 'https://ibjarates.com/API/GoldRates/';

export interface ValidatedMetalRateInput {
  metalType: MetalType;
  purity: MetalPurity;
  price: number;
  currency: 'INR';
  unit: MetalRateUnit;
  source: 'IBJA' | 'AUGMONT';
  rateType: 'BENCHMARK' | 'BUY' | 'SELL';
  publishedAt: string;
  fetchedAt: string;
}

const rawIbjaRateItemSchema = z.object({
  metalType: z.enum(['GOLD', 'SILVER']),
  purity: z.enum(['999', '916', '750', '585']),
  price: z.number().finite().positive().max(10_000_000),
  currency: z.literal('INR').default('INR'),
  unit: z.enum(['GRAM', 'KG']),
  publishedAt: z
    .string()
    .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Invalid timestamp'),
});

export function isIbjaConfigured(): boolean {
  return Boolean(process.env.IBJA_API_TOKEN || env.ibjaApiToken);
}

/**
 * Formats a Date into DD/MM/YYYY in IST (Asia/Kolkata) as required by ibjarates.com API.
 */
export function formatIbjaDateParam(date = new Date()): string {
  const ist = new Date(
    date.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
  );
  const dd = String(ist.getDate()).padStart(2, '0');
  const mm = String(ist.getMonth() + 1).padStart(2, '0');
  const yyyy = ist.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function buildIbjaRequestUrl(now = new Date()): string {
  const token = (process.env.IBJA_API_TOKEN || env.ibjaApiToken).trim();
  const baseUrl = (
    process.env.IBJA_API_BASE_URL ||
    env.ibjaApiBaseUrl ||
    DEFAULT_IBJA_BASE_URL
  ).trim();
  const dateStr = formatIbjaDateParam(now);
  const url = new URL(baseUrl);
  url.searchParams.set('ACCESS_TOKEN', token);
  url.searchParams.set('START_DATE', dateStr);
  url.searchParams.set('END_DATE', dateStr);
  return url.toString();
}

/**
 * Normalizes a normalized rate item list OR standard IBJA record object containing
 * 10-gram Gold purities & 1-kg Silver 999 into explicit per-GRAM and per-KG records.
 */
export function normalizeIbjaSessionRecord(
  record: Record<string, unknown>,
  fetchedAt = new Date().toISOString()
): ValidatedMetalRateInput[] {
  const rawDate = String(
    record.publishedAt || record.RateDate || record.Date || fetchedAt
  );
  const parsedDate = new Date(rawDate);
  const publishedAt = Number.isNaN(parsedDate.getTime())
    ? fetchedAt
    : parsedDate.toISOString();

  const out: ValidatedMetalRateInput[] = [];
  const goldMap: Array<{ keys: string[]; purity: MetalPurity }> = [
    { keys: ['Gold999', '999', 'gold999'], purity: '999' },
    { keys: ['Gold916', '916', 'gold916'], purity: '916' },
    { keys: ['Gold750', '750', 'gold750'], purity: '750' },
    { keys: ['Gold585', '585', 'gold585'], purity: '585' },
  ];

  // IBJA official Gold tables quote per 10 grams -> convert cleanly to 1 gram
  for (const g of goldMap) {
    for (const k of g.keys) {
      const val = Number(record[k]);
      if (Number.isFinite(val) && val > 0) {
        out.push({
          metalType: 'GOLD',
          purity: g.purity,
          price: Math.round((val / 10) * 100) / 100,
          currency: 'INR',
          unit: 'GRAM',
          source: 'IBJA',
          rateType: 'BENCHMARK',
          publishedAt,
          fetchedAt,
        });
        break;
      }
    }
  }

  // IBJA official Silver 999 quotes per 1 kg -> preserve exact KG AND derive per-GRAM (/1000)
  for (const k of ['Silver999', 'silver999', 'Silver']) {
    const kgVal = Number(record[k]);
    if (Number.isFinite(kgVal) && kgVal > 0) {
      out.push({
        metalType: 'SILVER',
        purity: '999',
        price: Math.round(kgVal * 100) / 100,
        currency: 'INR',
        unit: 'KG',
        source: 'IBJA',
        rateType: 'BENCHMARK',
        publishedAt,
        fetchedAt,
      });
      out.push({
        metalType: 'SILVER',
        purity: '999',
        price: Math.round((kgVal / 1000) * 100) / 100,
        currency: 'INR',
        unit: 'GRAM',
        source: 'IBJA',
        rateType: 'BENCHMARK',
        publishedAt,
        fetchedAt,
      });
      break;
    }
  }

  return out;
}

/**
 * Validates and normalizes an authorized IBJA rate payload.
 * Enforces INR currency, supported purity, explicit GRAM/KG unit (never mixing),
 * finite positive price, and valid publication timestamp.
 */
export function validateIbjaRateItems(
  rawItems: unknown[],
  fetchedAt = new Date().toISOString()
): ValidatedMetalRateInput[] {
  const valid: ValidatedMetalRateInput[] = [];
  for (const raw of rawItems) {
    const parsed = rawIbjaRateItemSchema.safeParse(raw);
    if (parsed.success) {
      const item = parsed.data;
      if (item.metalType === 'SILVER' && item.purity !== '999') continue;
      if (item.metalType === 'GOLD' && item.unit !== 'GRAM') continue;

      valid.push({
        metalType: item.metalType,
        purity: item.purity,
        price: Math.round(item.price * 100) / 100,
        currency: 'INR',
        unit: item.unit,
        source: 'IBJA',
        rateType: 'BENCHMARK',
        publishedAt: new Date(item.publishedAt).toISOString(),
        fetchedAt,
      });
    } else if (raw && typeof raw === 'object') {
      valid.push(
        ...normalizeIbjaSessionRecord(raw as Record<string, unknown>, fetchedAt)
      );
    }
  }
  return valid;
}

export async function fetchAuthorizedIbjaRates(): Promise<{
  ok: boolean;
  rates: ValidatedMetalRateInput[];
  error?: string;
}> {
  const token = (process.env.IBJA_API_TOKEN || env.ibjaApiToken).trim();

  if (!token) {
    return {
      ok: false,
      rates: [],
      error:
        'IBJA_API_TOKEN is not configured. Official subscription access token required for ibjarates.com/API/GoldRates/.',
    };
  }

  try {
    const requestUrl = buildIbjaRequestUrl();
    const res = await fetch(requestUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return {
        ok: false,
        rates: [],
        error: `IBJA API returned HTTP ${res.status}`,
      };
    }

    const json = (await res.json()) as {
      data?: unknown[];
      rates?: unknown[];
      GoldRates?: unknown[];
    };
    const candidates = Array.isArray(json.rates)
      ? json.rates
      : Array.isArray(json.data)
        ? json.data
        : Array.isArray(json.GoldRates)
          ? json.GoldRates
          : Array.isArray(json)
            ? json
            : json && typeof json === 'object'
              ? [json]
              : [];

    const validated = validateIbjaRateItems(candidates);
    if (validated.length === 0) {
      return {
        ok: false,
        rates: [],
        error: 'IBJA API response failed rate schema/purity/unit validation',
      };
    }

    return { ok: true, rates: validated };
  } catch (err) {
    return {
      ok: false,
      rates: [],
      error: err instanceof Error ? err.message : 'Failed to reach IBJA endpoint',
    };
  }
}

export function buildIbjaFeedHealth(meta: {
  lastFetchAttemptAt?: string;
  lastSuccessfulFetchAt?: string;
  lastError?: string;
  isStale: boolean;
}): ProviderFeedHealthDTO {
  const configured = isIbjaConfigured();
  return {
    source: 'IBJA',
    displayName: 'IBJA Official Benchmark (AM 12:30 / PM 18:30 IST)',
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
      'Morning session (~12:35 IST) & Evening session (~18:35 IST) per IBJA publication schedule',
    documentationUrl: IBJA_DOCS_URL,
    requiredEnvVars: ['IBJA_API_TOKEN', 'IBJA_API_BASE_URL'],
  };
}
