import type {
  GoldPurity,
  LatestMetalRatesPayloadDTO,
  MetalAnalysisPeriod,
  MetalCalculatorInput,
  MetalPriceAnalysisDTO,
  MetalPurchaseCalculatorResultDTO,
  MetalPurity,
  MetalRateSource,
  MetalRateUnit,
  MetalType,
  PreciousMetalRateDTO,
} from '@expensemanager/shared';
import { getDataStore } from '../dataStore.js';
import { STANDARD_BULLION_GST_PERCENT } from './augmont.service.js';
import { fetchSlnBullionLiveRates } from './slnBullion.service.js';

const TROY_OUNCE_IN_GRAMS = 31.1034768;
const SPOT_CACHE_TTL_MS = 5 * 60 * 1000;
const HISTORY_CACHE_TTL_MS = 15 * 60 * 1000;

const GOLD_PURITY_FACTORS: Record<GoldPurity, number> = {
  '999': 1,
  '916': 0.916,
  '750': 0.75,
  '585': 0.585,
};

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: {
        regularMarketPrice?: number;
        regularMarketTime?: number;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          close?: Array<number | null>;
        }>;
      };
    }>;
  };
}

interface JsDelivrCurrencyResponse {
  date?: string;
  xau?: { inr?: number };
  xag?: { inr?: number };
}

interface SpotCacheEntry {
  fetchedAtMs: number;
  payload: LatestMetalRatesPayloadDTO;
}

interface HistoryCacheEntry {
  fetchedAtMs: number;
  points: Array<{ timestampSec: number; priceInrPerGram999: number }>;
}

let spotCache: SpotCacheEntry | null = null;
const historyCache = new Map<string, HistoryCacheEntry>();

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function getYahooRangeInterval(period: MetalAnalysisPeriod): {
  range: string;
  interval: string;
} {
  switch (period) {
    case 'TODAY':
      return { range: '5d', interval: '15m' };
    case '7D':
      return { range: '7d', interval: '1h' };
    case '30D':
      return { range: '1mo', interval: '1d' };
    case '3M':
      return { range: '3mo', interval: '1d' };
    case '6M':
      return { range: '6mo', interval: '1d' };
    case '1Y':
      return { range: '1y', interval: '1d' };
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ExpenseManager/1.0)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Upstream market feed returned HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYahooSeries(
  symbol: string,
  range: string,
  interval: string
): Promise<{
  spotPrice: number | null;
  spotTimeSec: number;
  points: Array<{ t: number; close: number }>;
}> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}`;
  const json = await fetchJsonWithTimeout<YahooChartResponse>(url);
  const result = json.chart?.result?.[0];
  if (!result) {
    throw new Error(`No chart data returned for ${symbol}`);
  }
  const timestamps = result.timestamp ?? [];
  const closes = result.indicators?.quote?.[0]?.close ?? [];
  const points: Array<{ t: number; close: number }> = [];
  for (let i = 0; i < timestamps.length; i++) {
    const t = timestamps[i];
    const c = closes[i];
    if (typeof t === 'number' && typeof c === 'number' && Number.isFinite(c) && c > 0) {
      points.push({ t, close: c });
    }
  }
  const spotPrice =
    typeof result.meta?.regularMarketPrice === 'number' &&
    result.meta.regularMarketPrice > 0
      ? result.meta.regularMarketPrice
      : (points.at(-1)?.close ?? null);
  const spotTimeSec =
    typeof result.meta?.regularMarketTime === 'number'
      ? result.meta.regularMarketTime
      : (points.at(-1)?.t ?? Math.floor(Date.now() / 1000));
  return { spotPrice, spotTimeSec, points };
}

async function fetchFallbackSpotInr(): Promise<{
  gold24kPerGram: number;
  silver999PerGram: number;
  publishedAtIso: string;
}> {
  const [xau, xag] = await Promise.all([
    fetchJsonWithTimeout<JsDelivrCurrencyResponse>(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xau.json'
    ),
    fetchJsonWithTimeout<JsDelivrCurrencyResponse>(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xag.json'
    ),
  ]);
  const goldOzInr = xau.xau?.inr;
  const silverOzInr = xag.xag?.inr;
  if (!goldOzInr || !silverOzInr) {
    throw new Error('Fallback XAU/XAG INR quotes unavailable');
  }
  const dateStr = xau.date || new Date().toISOString().slice(0, 10);
  return {
    gold24kPerGram: round2(goldOzInr / TROY_OUNCE_IN_GRAMS),
    silver999PerGram: round2(silverOzInr / TROY_OUNCE_IN_GRAMS),
    publishedAtIso: `${dateStr}T12:00:00+05:30`,
  };
}

function makeSnapshot(input: {
  id: string;
  metalType: MetalType;
  purity: MetalPurity;
  price: number;
  unit: MetalRateUnit;
  source: MetalRateSource;
  publishedAt: string;
  fetchedAt: string;
}): PreciousMetalRateDTO {
  return {
    id: input.id,
    metalType: input.metalType,
    purity: input.purity,
    price: round2(input.price),
    currency: 'INR',
    unit: input.unit,
    source: input.source,
    rateType: 'BENCHMARK',
    publishedAt: input.publishedAt,
    fetchedAt: input.fetchedAt,
    createdAt: input.fetchedAt,
  };
}

function buildLatestPayloadFromPerGram(input: {
  gold24kPerGram: number;
  silver999PerGram: number;
  source: MetalRateSource;
  publishedAt: string;
  fetchedAt: string;
}): LatestMetalRatesPayloadDTO {
  const g999 = makeSnapshot({
    id: `${input.source.toLowerCase()}-gold-999-${input.publishedAt}`,
    metalType: 'GOLD',
    purity: '999',
    price: input.gold24kPerGram,
    unit: 'GRAM',
    source: input.source,
    publishedAt: input.publishedAt,
    fetchedAt: input.fetchedAt,
  });
  const g916 = makeSnapshot({
    id: `${input.source.toLowerCase()}-gold-916-${input.publishedAt}`,
    metalType: 'GOLD',
    purity: '916',
    price: input.gold24kPerGram * GOLD_PURITY_FACTORS['916'],
    unit: 'GRAM',
    source: input.source,
    publishedAt: input.publishedAt,
    fetchedAt: input.fetchedAt,
  });
  const g750 = makeSnapshot({
    id: `${input.source.toLowerCase()}-gold-750-${input.publishedAt}`,
    metalType: 'GOLD',
    purity: '750',
    price: input.gold24kPerGram * GOLD_PURITY_FACTORS['750'],
    unit: 'GRAM',
    source: input.source,
    publishedAt: input.publishedAt,
    fetchedAt: input.fetchedAt,
  });
  const g585 = makeSnapshot({
    id: `${input.source.toLowerCase()}-gold-585-${input.publishedAt}`,
    metalType: 'GOLD',
    purity: '585',
    price: input.gold24kPerGram * GOLD_PURITY_FACTORS['585'],
    unit: 'GRAM',
    source: input.source,
    publishedAt: input.publishedAt,
    fetchedAt: input.fetchedAt,
  });

  const sGram = makeSnapshot({
    id: `${input.source.toLowerCase()}-silver-gram-${input.publishedAt}`,
    metalType: 'SILVER',
    purity: '999',
    price: input.silver999PerGram,
    unit: 'GRAM',
    source: input.source,
    publishedAt: input.publishedAt,
    fetchedAt: input.fetchedAt,
  });
  const sKg = makeSnapshot({
    id: `${input.source.toLowerCase()}-silver-kg-${input.publishedAt}`,
    metalType: 'SILVER',
    purity: '999',
    price: input.silver999PerGram * 1000,
    unit: 'KG',
    source: input.source,
    publishedAt: input.publishedAt,
    fetchedAt: input.fetchedAt,
  });

  return {
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    goldPerGram: {
      '999': g999,
      '916': g916,
      '750': g750,
      '585': g585,
    },
    silver999PerGram: sGram,
    silver999PerKg: sKg,
    comparison: {
      gold24k: {
        benchmark: g999,
        providerBuy: null,
        providerSell: null,
        gstPercent: STANDARD_BULLION_GST_PERCENT,
        spreadInr: null,
      },
      silver999PerGram: {
        benchmark: sGram,
        providerBuy: null,
        providerSell: null,
        gstPercent: STANDARD_BULLION_GST_PERCENT,
        spreadInr: null,
      },
    },
    feeds: {
      ibja: {
        source: 'IBJA',
        displayName:
          input.source === 'SLN_BULLION'
            ? 'SLN Bullion Live Spot (slnbullion.in)'
            : 'COMEX + FX Live Market Feed (Public Spot)',
        configured: true,
        status: 'ACTIVE',
        lastFetchAttemptAt: input.fetchedAt,
        lastSuccessfulFetchAt: input.fetchedAt,
        isStale: false,
        scheduleDescription:
          input.source === 'SLN_BULLION'
            ? 'Live Indian Bullion Spot rates from https://slnbullion.in/ (excl. 3% GST)'
            : 'Live global COMEX Gold/Silver futures converted via live USD/INR FX',
        documentationUrl:
          input.source === 'SLN_BULLION'
            ? 'https://slnbullion.in/'
            : 'https://www.indiagoldratesapi.com/Documentation.aspx',
        requiredEnvVars: ['IBJA_API_TOKEN', 'IBJA_API_BASE_URL'],
      },
      augmont: {
        source: 'AUGMONT',
        displayName: 'Augmont Bullion Live Partner Feed',
        configured: false,
        status: 'ONBOARDING_REQUIRED',
        isStale: true,
        scheduleDescription: 'Retail Buy/Sell execution requires merchant KYB',
        documentationUrl: 'https://business.augmont.com/',
        requiredEnvVars: ['AUGMONT_API_KEY', 'AUGMONT_API_SECRET', 'AUGMONT_BASE_URL'],
      },
    },
    cache: {
      cachedAt: input.fetchedAt,
      ttlSeconds: Math.floor(SPOT_CACHE_TTL_MS / 1000),
      isStale: false,
    },
  };
}

export async function getPublicLatestMetalRatesPayload(): Promise<LatestMetalRatesPayloadDTO> {
  const nowMs = Date.now();
  if (spotCache && nowMs - spotCache.fetchedAtMs < SPOT_CACHE_TTL_MS) {
    return spotCache.payload;
  }

  const fetchedAt = new Date().toISOString();
  try {
    const sln = await fetchSlnBullionLiveRates();
    const payload = buildLatestPayloadFromPerGram({
      gold24kPerGram: sln.gold24kPerGram,
      silver999PerGram: sln.silver999PerGram,
      source: 'SLN_BULLION',
      publishedAt: sln.fetchedAt,
      fetchedAt,
    });

    // Store snapshot in repository archive cleanly
    try {
      const store = getDataStore();
      await store.recordMetalRateSnapshots([
        payload.goldPerGram['999']!,
        payload.goldPerGram['916']!,
        payload.goldPerGram['750']!,
        payload.goldPerGram['585']!,
        payload.silver999PerGram!,
        payload.silver999PerKg!,
      ]);
    } catch {
      // Non-fatal if DB snapshot write skips
    }

    spotCache = { fetchedAtMs: nowMs, payload };
    return payload;
  } catch {
    // Fallback to COMEX + FX -> jsDelivr if SLN Bullion unreachable
    try {
      const [gold, silver, fx] = await Promise.all([
        fetchYahooSeries('GC=F', '1d', '15m'),
        fetchYahooSeries('SI=F', '1d', '15m'),
        fetchYahooSeries('INR=X', '5d', '1h'),
      ]);
      if (!gold.spotPrice || !silver.spotPrice || !fx.spotPrice) {
        throw new Error('Incomplete Yahoo spot response');
      }
      const gold24kPerGram = round2(
        (gold.spotPrice * fx.spotPrice) / TROY_OUNCE_IN_GRAMS
      );
      const silver999PerGram = round2(
        (silver.spotPrice * fx.spotPrice) / TROY_OUNCE_IN_GRAMS
      );
      const publishedAt = new Date(
        Math.max(gold.spotTimeSec, silver.spotTimeSec) * 1000
      ).toISOString();

      const payload = buildLatestPayloadFromPerGram({
        gold24kPerGram,
        silver999PerGram,
        source: 'MARKET_SPOT',
        publishedAt,
        fetchedAt,
      });
      spotCache = { fetchedAtMs: nowMs, payload };
      return payload;
    } catch {
      const fallback = await fetchFallbackSpotInr();
      const payload = buildLatestPayloadFromPerGram({
        gold24kPerGram: fallback.gold24kPerGram,
        silver999PerGram: fallback.silver999PerGram,
        source: 'MARKET_SPOT',
        publishedAt: fallback.publishedAtIso,
        fetchedAt,
      });
      spotCache = { fetchedAtMs: nowMs, payload };
      return payload;
    }
  }
}

function findNearestFx(
  fxPoints: Array<{ t: number; close: number }>,
  targetT: number,
  fallbackFx: number
): number {
  if (fxPoints.length === 0) return fallbackFx;
  let chosen = fxPoints[0].close;
  for (const pt of fxPoints) {
    if (pt.t <= targetT) {
      chosen = pt.close;
    } else {
      break;
    }
  }
  return chosen;
}

export async function getPublicMetalRateAnalysis(options: {
  metalType: MetalType;
  purity: MetalPurity;
  unit?: MetalRateUnit;
  period?: MetalAnalysisPeriod;
}): Promise<MetalPriceAnalysisDTO> {
  const period = options.period ?? '30D';
  const unit: MetalRateUnit = options.unit ?? 'GRAM';
  const cacheKey = `${options.metalType}-${period}`;
  const nowMs = Date.now();

  let baseSeries: Array<{ timestampSec: number; priceInrPerGram999: number }>;
  const cached = historyCache.get(cacheKey);
  if (cached && nowMs - cached.fetchedAtMs < HISTORY_CACHE_TTL_MS) {
    baseSeries = cached.points;
  } else {
    const symbol = options.metalType === 'GOLD' ? 'GC=F' : 'SI=F';
    const { range, interval } = getYahooRangeInterval(period);
    const fxRange = period === 'TODAY' ? '5d' : range;
    const fxInterval = period === 'TODAY' ? '1h' : interval;

    const [metalRes, fxRes] = await Promise.all([
      fetchYahooSeries(symbol, range, interval),
      fetchYahooSeries('INR=X', fxRange, fxInterval),
    ]);

    const fallbackFx = fxRes.spotPrice ?? fxRes.points.at(-1)?.close ?? 85;
    let metalPts = metalRes.points;
    if (period === 'TODAY' && metalPts.length > 0) {
      const latestT = metalPts[metalPts.length - 1].t;
      const lastDayCutoff = latestT - 24 * 60 * 60;
      const filtered = metalPts.filter((p) => p.t >= lastDayCutoff);
      if (filtered.length >= 2) {
        metalPts = filtered;
      }
    }

    baseSeries = metalPts.map((pt) => {
      const fxVal = findNearestFx(fxRes.points, pt.t, fallbackFx);
      return {
        timestampSec: pt.t,
        priceInrPerGram999: round2((pt.close * fxVal) / TROY_OUNCE_IN_GRAMS),
      };
    });

    historyCache.set(cacheKey, { fetchedAtMs: nowMs, points: baseSeries });
  }

  if (baseSeries.length === 0) {
    return {
      metalType: options.metalType,
      purity: options.purity,
      unit,
      period,
      timezone: 'Asia/Kolkata',
      dataAvailable: false,
      currentPrice: null,
      previousPrice: null,
      absoluteChange: null,
      percentChange: null,
      direction: 'UNAVAILABLE',
      highPrice: null,
      lowPrice: null,
      averagePrice: null,
      source: null,
      rateType: null,
      latestPublishedAt: null,
      previousPublishedAt: null,
      history: [],
    };
  }

  const purityFactor =
    options.metalType === 'GOLD'
      ? (GOLD_PURITY_FACTORS[options.purity as GoldPurity] ?? 1)
      : 1;
  const unitFactor = options.metalType === 'SILVER' && unit === 'KG' ? 1000 : 1;
  const fetchedIso = new Date().toISOString();

  // Align historical curve to live domestic SLN Bullion spot parity when active
  const latestPayload = await getPublicLatestMetalRatesPayload();
  const liveSpot999 =
    options.metalType === 'GOLD'
      ? (latestPayload.goldPerGram['999']?.price ?? null)
      : (latestPayload.silver999PerGram?.price ?? null);
  const activeSource: MetalRateSource =
    (options.metalType === 'GOLD'
      ? latestPayload.goldPerGram['999']?.source
      : latestPayload.silver999PerGram?.source) ?? 'MARKET_SPOT';
  const latestRaw999 = baseSeries[baseSeries.length - 1].priceInrPerGram999;
  const domesticBasisRatio =
    liveSpot999 && latestRaw999 > 0 ? liveSpot999 / latestRaw999 : 1;

  const history: PreciousMetalRateDTO[] = baseSeries.map((pt) => {
    const publishedAt = new Date(pt.timestampSec * 1000).toISOString();
    return {
      id: `${activeSource.toLowerCase()}-${options.metalType}-${options.purity}-${pt.timestampSec}`,
      metalType: options.metalType,
      purity: options.purity,
      price: round2(
        pt.priceInrPerGram999 * domesticBasisRatio * purityFactor * unitFactor
      ),
      currency: 'INR',
      unit,
      source: activeSource,
      rateType: 'BENCHMARK',
      publishedAt,
      fetchedAt: fetchedIso,
      createdAt: fetchedIso,
    };
  });

  // Append exact current live SLN Bullion snapshot as the latest timestamp point if newer
  if (liveSpot999 && history.length > 0) {
    const livePublishedIso =
      (options.metalType === 'GOLD'
        ? latestPayload.goldPerGram['999']?.publishedAt
        : latestPayload.silver999PerGram?.publishedAt) ?? fetchedIso;
    if (
      new Date(livePublishedIso).getTime() >
      new Date(history[history.length - 1].publishedAt).getTime()
    ) {
      history.push({
        id: `${activeSource.toLowerCase()}-live-${options.metalType}-${options.purity}`,
        metalType: options.metalType,
        purity: options.purity,
        price: round2(liveSpot999 * purityFactor * unitFactor),
        currency: 'INR',
        unit,
        source: activeSource,
        rateType: 'BENCHMARK',
        publishedAt: livePublishedIso,
        fetchedAt: fetchedIso,
        createdAt: fetchedIso,
      });
    }
  }

  const latest = history[history.length - 1];
  const previous = history[0];
  const currentPrice = latest.price;
  const previousPrice = previous.price;
  const absoluteChange = round2(currentPrice - previousPrice);
  const percentChange =
    previousPrice > 0
      ? round2(((currentPrice - previousPrice) / previousPrice) * 100)
      : 0;

  let direction: 'UP' | 'DOWN' | 'FLAT' = 'FLAT';
  if (Math.abs(percentChange) >= 0.05) {
    direction = absoluteChange > 0 ? 'UP' : 'DOWN';
  }

  const prices = history.map((h) => h.price);
  const highPrice = Math.max(...prices);
  const lowPrice = Math.min(...prices);
  const averagePrice = round2(
    prices.reduce((s, p) => s + p, 0) / prices.length
  );

  return {
    metalType: options.metalType,
    purity: options.purity,
    unit,
    period,
    timezone: 'Asia/Kolkata',
    dataAvailable: true,
    currentPrice,
    previousPrice,
    absoluteChange,
    percentChange,
    direction,
    highPrice,
    lowPrice,
    averagePrice,
    source: activeSource,
    rateType: 'BENCHMARK',
    latestPublishedAt: latest.publishedAt,
    previousPublishedAt: previous.publishedAt,
    history,
  };
}

export async function calculatePublicMetalEstimate(
  input: MetalCalculatorInput
): Promise<MetalPurchaseCalculatorResultDTO> {
  const latest = await getPublicLatestMetalRatesPayload();
  const applicable =
    input.metalType === 'GOLD'
      ? latest.goldPerGram[input.purity as GoldPurity]
      : latest.silver999PerGram;

  if (!applicable || applicable.price <= 0) {
    return {
      amountInr: input.amountInr,
      metalType: input.metalType,
      purity: input.purity,
      rateSource: null,
      rateType: null,
      applicablePricePerGram: null,
      estimatedQuantityGrams: null,
      gstPercent: STANDARD_BULLION_GST_PERCENT,
      gstAmountInr: 0,
      additionalChargesInr: 0,
      netMetalInvestmentInr: input.amountInr,
      estimatedTotalPayableInr: input.amountInr,
      isEstimate: true,
      dataAvailable: false,
      quoteTimestamp: null,
      disclaimer:
        'Live market quote temporarily unavailable. Please retry in a few moments.',
    };
  }

  const gstFactor = 1 + STANDARD_BULLION_GST_PERCENT / 100;
  const netMetalInvestmentInr = round2(input.amountInr / gstFactor);
  const gstAmountInr = round2(input.amountInr - netMetalInvestmentInr);
  const estimatedQuantityGrams = Number(
    (netMetalInvestmentInr / applicable.price).toFixed(4)
  );

  return {
    amountInr: input.amountInr,
    metalType: input.metalType,
    purity: input.purity,
    rateSource: applicable.source,
    rateType: applicable.rateType,
    applicablePricePerGram: applicable.price,
    estimatedQuantityGrams,
    gstPercent: STANDARD_BULLION_GST_PERCENT,
    gstAmountInr,
    additionalChargesInr: 0,
    netMetalInvestmentInr,
    estimatedTotalPayableInr: input.amountInr,
    isEstimate: true,
    dataAvailable: true,
    quoteTimestamp: applicable.publishedAt,
    disclaimer:
      'Indicative estimate from live COMEX spot & USD/INR FX conversion including 3% Indian bullion GST. Retail dealer spreads, customs duty, and making charges may vary.',
  };
}
