import type {
  MetalAnalysisPeriod,
  MetalPriceAnalysisDTO,
  MetalPurity,
  MetalRateUnit,
  MetalType,
} from '@expensemanager/shared';
import { getDataStore } from '../dataStore.js';
import { getIstClock } from './rateScheduler.service.js';

function getPeriodFromDate(period: MetalAnalysisPeriod): Date {
  const now = new Date();
  const { dateKey } = getIstClock(now);
  switch (period) {
    case 'TODAY':
      return new Date(`${dateKey}T00:00:00+05:30`);
    case '7D':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case '30D':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    case '3M':
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    case '6M':
      return new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
    case '1Y':
      return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
  }
}

export async function analyzeMetalRateHistory(options: {
  metalType: MetalType;
  purity: MetalPurity;
  unit?: MetalRateUnit;
  period?: MetalAnalysisPeriod;
}): Promise<MetalPriceAnalysisDTO> {
  const period = options.period ?? '30D';
  const unit: MetalRateUnit = options.unit ?? 'GRAM';
  const fromDate = getPeriodFromDate(period).toISOString();

  const store = getDataStore();
  const history = await store.listMetalRateHistory({
    metalType: options.metalType,
    purity: options.purity,
    unit,
    fromDate,
  });

  if (history.length === 0) {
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

  const latest = history[history.length - 1];
  const previous = history.length > 1 ? history[0] : latest;

  const currentPrice = latest.price;
  const previousPrice = previous.price;
  const absoluteChange =
    Math.round((currentPrice - previousPrice) * 100) / 100;
  const percentChange =
    previousPrice > 0
      ? Math.round(((currentPrice - previousPrice) / previousPrice) * 10000) / 100
      : 0;

  let direction: 'UP' | 'DOWN' | 'FLAT' = 'FLAT';
  if (Math.abs(percentChange) >= 0.05) {
    direction = absoluteChange > 0 ? 'UP' : 'DOWN';
  }

  const prices = history.map((h) => h.price);
  const highPrice = Math.max(...prices);
  const lowPrice = Math.min(...prices);
  const averagePrice =
    Math.round((prices.reduce((sum, p) => sum + p, 0) / prices.length) * 100) /
    100;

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
    source: latest.source,
    rateType: latest.rateType,
    latestPublishedAt: latest.publishedAt,
    previousPublishedAt: previous.publishedAt,
    history,
  };
}
