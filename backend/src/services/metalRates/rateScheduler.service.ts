import type {
  LatestMetalRatesPayloadDTO,
  PreciousMetalRateDTO,
} from '@expensemanager/shared';
import { env } from '../../config/env.js';
import { getDataStore } from '../dataStore.js';
import {
  STANDARD_BULLION_GST_PERCENT,
  buildAugmontFeedHealth,
  fetchAuthorizedAugmontRates,
  isAugmontRateFeedConfigured,
} from './augmont.service.js';
import {
  buildIbjaFeedHealth,
  fetchAuthorizedIbjaRates,
  isIbjaConfigured,
} from './ibja.service.js';

interface SchedulerMeta {
  cachedAtMs: number;
  ibjaAttemptAt?: string;
  ibjaSuccessAt?: string;
  ibjaError?: string;
  augmontAttemptAt?: string;
  augmontSuccessAt?: string;
  augmontError?: string;
  lastIbjaSessionTag?: string;
}

const schedulerMeta: SchedulerMeta = {
  cachedAtMs: 0,
};

let schedulerInterval: ReturnType<typeof setInterval> | null = null;
let refreshPromise: Promise<void> | null = null;

/**
 * Returns IST (Asia/Kolkata) hour/minute & date string for IBJA session alignment.
 */
export function getIstClock(date = new Date()) {
  const istStr = date.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const istDate = new Date(istStr);
  const yyyy = istDate.getFullYear();
  const mm = String(istDate.getMonth() + 1).padStart(2, '0');
  const dd = String(istDate.getDate()).padStart(2, '0');
  return {
    hour: istDate.getHours(),
    minute: istDate.getMinutes(),
    dateKey: `${yyyy}-${mm}-${dd}`,
  };
}

/**
 * Determines expected IBJA session tag in IST:
 * - Before 12:35 IST: previous session
 * - 12:35..18:34 IST: MORNING session
 * - >= 18:35 IST: EVENING session
 */
export function getExpectedIbjaSessionTag(now = new Date()): string {
  const { hour, minute, dateKey } = getIstClock(now);
  const mins = hour * 60 + minute;
  if (mins >= 18 * 60 + 35) return `${dateKey}-PM`;
  if (mins >= 12 * 60 + 35) return `${dateKey}-AM`;
  return `${dateKey}-PRE`;
}

async function runWithRetry<T extends { ok: boolean }>(
  fn: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  let lastResult = await fn();
  for (let attempt = 2; attempt <= maxAttempts && !lastResult.ok; attempt++) {
    await new Promise((r) => setTimeout(r, attempt * 150));
    lastResult = await fn();
  }
  return lastResult;
}

/**
 * Refreshes precious metal rates into the database & cache, respecting rate limits
 * and retaining previously persisted rates if a provider fails.
 */
export async function refreshMetalRates(force = false): Promise<void> {
  const ttlMs = env.metalRatesCacheTtlSeconds * 1000;
  const nowMs = Date.now();
  if (!force && schedulerMeta.cachedAtMs > 0 && nowMs - schedulerMeta.cachedAtMs < ttlMs) {
    return;
  }
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const store = getDataStore();
    const nowIso = new Date().toISOString();

    if (isIbjaConfigured()) {
      schedulerMeta.ibjaAttemptAt = nowIso;
      const ibjaRes = await runWithRetry(fetchAuthorizedIbjaRates, 2);
      if (ibjaRes.ok && ibjaRes.rates.length > 0) {
        await store.recordMetalRateSnapshots(ibjaRes.rates);
        schedulerMeta.ibjaSuccessAt = nowIso;
        schedulerMeta.ibjaError = undefined;
        schedulerMeta.lastIbjaSessionTag = getExpectedIbjaSessionTag();
      } else {
        schedulerMeta.ibjaError = ibjaRes.error;
      }
    }

    if (isAugmontRateFeedConfigured()) {
      schedulerMeta.augmontAttemptAt = nowIso;
      const augRes = await runWithRetry(fetchAuthorizedAugmontRates, 2);
      if (augRes.ok && augRes.rates.length > 0) {
        await store.recordMetalRateSnapshots(augRes.rates);
        schedulerMeta.augmontSuccessAt = nowIso;
        schedulerMeta.augmontError = undefined;
      } else {
        schedulerMeta.augmontError = augRes.error;
      }
    }

    schedulerMeta.cachedAtMs = Date.now();
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

function pickPreferredRate(
  rates: PreciousMetalRateDTO[],
  metalType: 'GOLD' | 'SILVER',
  purity: '999' | '916' | '750' | '585',
  unit: 'GRAM' | 'KG',
  rateType?: 'BENCHMARK' | 'BUY' | 'SELL',
  source?: 'IBJA' | 'AUGMONT'
): PreciousMetalRateDTO | null {
  const matches = rates.filter(
    (r) =>
      r.metalType === metalType &&
      r.purity === purity &&
      r.unit === unit &&
      (!rateType || r.rateType === rateType) &&
      (!source || r.source === source)
  );
  if (matches.length === 0) return null;
  // Prefer IBJA benchmark when rateType omitted, else latest publishedAt
  matches.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return matches[0];
}

export async function getLatestMetalRatesPayload(): Promise<LatestMetalRatesPayloadDTO> {
  await refreshMetalRates(false);

  const store = getDataStore();
  const allRates = await store.getLatestMetalRates();

  const gold24kBench = pickPreferredRate(allRates, 'GOLD', '999', 'GRAM', 'BENCHMARK');
  const gold24kBuy = pickPreferredRate(allRates, 'GOLD', '999', 'GRAM', 'BUY');
  const gold24kSell = pickPreferredRate(allRates, 'GOLD', '999', 'GRAM', 'SELL');

  const silverGramBench = pickPreferredRate(allRates, 'SILVER', '999', 'GRAM', 'BENCHMARK');
  const silverGramBuy = pickPreferredRate(allRates, 'SILVER', '999', 'GRAM', 'BUY');
  const silverGramSell = pickPreferredRate(allRates, 'SILVER', '999', 'GRAM', 'SELL');
  const silverKg =
    pickPreferredRate(allRates, 'SILVER', '999', 'KG', 'BENCHMARK') ??
    pickPreferredRate(allRates, 'SILVER', '999', 'KG', 'BUY');

  const ttlMs = env.metalRatesCacheTtlSeconds * 1000;
  const newestFetchMs = allRates.reduce((max, r) => {
    const t = new Date(r.fetchedAt).getTime();
    return t > max ? t : max;
  }, 0);
  const ageExceeded = newestFetchMs > 0 && Date.now() - newestFetchMs > ttlMs * 3;
  const hasError = Boolean(schedulerMeta.ibjaError || schedulerMeta.augmontError);
  const isStale = Boolean(allRates.length === 0 || ageExceeded || hasError);

  const gold24kSpread =
    gold24kBuy && gold24kSell
      ? Math.round((gold24kBuy.price - gold24kSell.price) * 100) / 100
      : null;
  const silverSpread =
    silverGramBuy && silverGramSell
      ? Math.round((silverGramBuy.price - silverGramSell.price) * 100) / 100
      : null;

  return {
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    goldPerGram: {
      '999': gold24kBench ?? gold24kBuy ?? undefined,
      '916':
        pickPreferredRate(allRates, 'GOLD', '916', 'GRAM', 'BENCHMARK') ??
        pickPreferredRate(allRates, 'GOLD', '916', 'GRAM', 'BUY') ??
        undefined,
      '750':
        pickPreferredRate(allRates, 'GOLD', '750', 'GRAM', 'BENCHMARK') ??
        pickPreferredRate(allRates, 'GOLD', '750', 'GRAM', 'BUY') ??
        undefined,
      '585':
        pickPreferredRate(allRates, 'GOLD', '585', 'GRAM', 'BENCHMARK') ??
        pickPreferredRate(allRates, 'GOLD', '585', 'GRAM', 'BUY') ??
        undefined,
    },
    silver999PerGram: silverGramBench ?? silverGramBuy ?? null,
    silver999PerKg: silverKg ?? null,
    comparison: {
      gold24k: {
        benchmark: gold24kBench,
        providerBuy: gold24kBuy,
        providerSell: gold24kSell,
        gstPercent: gold24kBuy ? STANDARD_BULLION_GST_PERCENT : null,
        spreadInr: gold24kSpread,
      },
      silver999PerGram: {
        benchmark: silverGramBench,
        providerBuy: silverGramBuy,
        providerSell: silverGramSell,
        gstPercent: silverGramBuy ? STANDARD_BULLION_GST_PERCENT : null,
        spreadInr: silverSpread,
      },
    },
    feeds: {
      ibja: buildIbjaFeedHealth({
        lastFetchAttemptAt: schedulerMeta.ibjaAttemptAt,
        lastSuccessfulFetchAt: schedulerMeta.ibjaSuccessAt,
        lastError: schedulerMeta.ibjaError,
        isStale: !isIbjaConfigured() || Boolean(schedulerMeta.ibjaError) || ageExceeded,
      }),
      augmont: buildAugmontFeedHealth({
        lastFetchAttemptAt: schedulerMeta.augmontAttemptAt,
        lastSuccessfulFetchAt: schedulerMeta.augmontSuccessAt,
        lastError: schedulerMeta.augmontError,
        isStale:
          !isAugmontRateFeedConfigured() ||
          Boolean(schedulerMeta.augmontError) ||
          ageExceeded,
      }),
    },
    cache: {
      cachedAt:
        schedulerMeta.cachedAtMs > 0
          ? new Date(schedulerMeta.cachedAtMs).toISOString()
          : new Date().toISOString(),
      ttlSeconds: env.metalRatesCacheTtlSeconds,
      isStale,
      staleReason: hasError
        ? schedulerMeta.ibjaError || schedulerMeta.augmontError
        : allRates.length === 0
          ? 'No authorized IBJA or Augmont rates have been synced yet'
          : ageExceeded
            ? 'Retaining last verified rates while waiting for next provider refresh'
            : undefined,
    },
  };
}

export function startMetalRateScheduler() {
  if (schedulerInterval) return;
  // Initial non-blocking check if credentials are configured
  void refreshMetalRates(false);

  // Align polling to cache TTL & IBJA AM/PM schedule check every 5 minutes
  const checkMs = Math.max(60_000, env.metalRatesCacheTtlSeconds * 1000);
  schedulerInterval = setInterval(() => {
    const expectedTag = getExpectedIbjaSessionTag();
    const needsIbjaSession =
      isIbjaConfigured() && schedulerMeta.lastIbjaSessionTag !== expectedTag;
    void refreshMetalRates(needsIbjaSession);
  }, checkMs);

  schedulerInterval.unref();
}

export function stopMetalRateScheduler() {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
}
