import type {
  LatestMetalRatesPayloadDTO,
  MetalAnalysisPeriod,
  MetalPriceAnalysisDTO,
  MetalPurchaseCalculatorResultDTO,
  MetalPurity,
  MetalType,
  PreciousMetalRateDTO,
} from '@expensemanager/shared';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  Clock,
  Minus,
  RefreshCw,
  Scale,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedNumber } from '../ds/AnimatedNumber';
import { EditorialCard } from '../ds/MotionPrimitives';
import { metalRatesApi } from '../../services/userApi';

const PERIOD_OPTIONS: Array<{ value: MetalAnalysisPeriod; label: string }> = [
  { value: 'TODAY', label: 'Today' },
  { value: '7D', label: '7 Days' },
  { value: '30D', label: '30 Days' },
  { value: '3M', label: '3 Months' },
  { value: '6M', label: '6 Months' },
  { value: '1Y', label: '1 Year' },
];

const GOLD_PURITY_ROWS: Array<{
  purity: '999' | '916' | '750' | '585';
  title: string;
  karat: string;
}> = [
  { purity: '999', title: '24K Gold', karat: '999 Purity' },
  { purity: '916', title: '22K Gold', karat: '916 Purity' },
  { purity: '750', title: '18K Gold', karat: '750 Purity' },
  { purity: '585', title: '14K Gold', karat: '585 Purity' },
];

function formatInr(amount: number, decimals = 2): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatIstTimestamp(iso?: string | null): string {
  if (!iso) return 'Not yet synced';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Invalid timestamp';
  return (
    d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

function RateValueText({
  rate,
  unitSuffix,
}: {
  rate: PreciousMetalRateDTO | null | undefined;
  unitSuffix: string;
}) {
  if (!rate) {
    return (
      <span className="text-sm font-semibold opacity-75">
        Awaiting Authorized API Feed
      </span>
    );
  }
  return (
    <span className="font-extrabold font-display tabular-nums">
      <AnimatedNumber value={rate.price} formatter={(v) => formatInr(v, 2)} />{' '}
      <span className="text-xs font-semibold opacity-80">{unitSuffix}</span>
    </span>
  );
}

export function MetalRatesMonitorSection({
  isDemoMode,
  defaultCalcAmount = 5000,
}: {
  isDemoMode: boolean;
  defaultCalcAmount?: number;
}) {
  const [selectedAsset, setSelectedAsset] = useState<{
    metalType: MetalType;
    purity: MetalPurity;
    label: string;
  }>({ metalType: 'GOLD', purity: '999', label: '24K Gold (999)' });
  const [selectedPeriod, setSelectedPeriod] =
    useState<MetalAnalysisPeriod>('30D');

  // Calculator state (empty by default until user enters amount)
  const [calcAmountInput, setCalcAmountInput] = useState(
    defaultCalcAmount && defaultCalcAmount > 0 ? String(defaultCalcAmount) : ''
  );
  const [calcMetal, setCalcMetal] = useState<MetalType>('GOLD');
  const [calcGoldPurity, setCalcGoldPurity] = useState<'999' | '916' | '750' | '585'>('999');

  const ratesQuery = useQuery<LatestMetalRatesPayloadDTO>({
    queryKey: ['savings-metal-rates-latest', isDemoMode],
    queryFn: async () => {
      const emptyFallback = (): LatestMetalRatesPayloadDTO => {
        const emptyIbja = {
          source: 'IBJA' as const,
          displayName: 'IBJA Gold & Silver Benchmark Rates',
          configured: false,
          status: 'ONBOARDING_REQUIRED' as const,
          isStale: true,
          scheduleDescription: 'Morning (12:00 PM IST) & Evening (5:30 PM IST)',
          documentationUrl: 'https://www.indiagoldratesapi.com/Documentation.aspx',
          requiredEnvVars: ['IBJA_API_TOKEN', 'IBJA_API_BASE_URL'],
        };
        const emptyAugmont = {
          source: 'AUGMONT' as const,
          displayName: 'Augmont Bullion Live Feed',
          configured: false,
          status: 'ONBOARDING_REQUIRED' as const,
          isStale: true,
          scheduleDescription: 'Real-time buy/sell rates',
          documentationUrl: 'https://business.augmont.com/',
          requiredEnvVars: ['AUGMONT_API_KEY', 'AUGMONT_API_SECRET', 'AUGMONT_BASE_URL'],
        };
        return {
          currency: 'INR',
          timezone: 'Asia/Kolkata',
          goldPerGram: {},
          silver999PerGram: null,
          silver999PerKg: null,
          comparison: {
            gold24k: {
              benchmark: null,
              providerBuy: null,
              providerSell: null,
              gstPercent: 3,
              spreadInr: null,
            },
            silver999PerGram: {
              benchmark: null,
              providerBuy: null,
              providerSell: null,
              gstPercent: 3,
              spreadInr: null,
            },
          },
          feeds: {
            ibja: emptyIbja,
            augmont: emptyAugmont,
          },
          cache: {
            cachedAt: new Date().toISOString(),
            ttlSeconds: 300,
            isStale: true,
            staleReason:
              'Awaiting authorized backend IBJA / Augmont API configuration.',
          },
        };
      };

      if (isDemoMode) {
        try {
          return await metalRatesApi.getPublicLatest();
        } catch {
          return emptyFallback();
        }
      }
      try {
        const partnerData = await metalRatesApi.getLatest();
        if (partnerData.goldPerGram['999'] || partnerData.silver999PerGram) {
          return partnerData;
        }
        return await metalRatesApi.getPublicLatest();
      } catch {
        try {
          return await metalRatesApi.getPublicLatest();
        } catch {
          return emptyFallback();
        }
      }
    },
    refetchInterval: 300_000, // Automatic refresh from backend cache every 5 mins
    staleTime: 60_000,
  });

  const analysisQuery = useQuery<MetalPriceAnalysisDTO>({
    queryKey: [
      'savings-metal-rates-analysis',
      isDemoMode,
      selectedAsset.metalType,
      selectedAsset.purity,
      selectedPeriod,
    ],
    queryFn: async () => {
      const emptyAnalysis: MetalPriceAnalysisDTO = {
        metalType: selectedAsset.metalType,
        purity: selectedAsset.purity,
        unit: 'GRAM',
        period: selectedPeriod,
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
      if (isDemoMode) {
        try {
          return await metalRatesApi.getPublicAnalysis(
            selectedAsset.metalType,
            selectedAsset.purity,
            selectedPeriod
          );
        } catch {
          return emptyAnalysis;
        }
      }
      try {
        const partnerAnalysis = await metalRatesApi.getAnalysis(
          selectedAsset.metalType,
          selectedAsset.purity,
          selectedPeriod
        );
        if (partnerAnalysis.dataAvailable && partnerAnalysis.history.length > 0) {
          return partnerAnalysis;
        }
        return await metalRatesApi.getPublicAnalysis(
          selectedAsset.metalType,
          selectedAsset.purity,
          selectedPeriod
        );
      } catch {
        try {
          return await metalRatesApi.getPublicAnalysis(
            selectedAsset.metalType,
            selectedAsset.purity,
            selectedPeriod
          );
        } catch {
          return emptyAnalysis;
        }
      }
    },
    staleTime: 60_000,
  });

  const calcNumericAmount = Math.max(0, Number(calcAmountInput) || 0);
  const effectiveCalcPurity: MetalPurity =
    calcMetal === 'SILVER' ? '999' : calcGoldPurity;

  const calcQuery = useQuery<MetalPurchaseCalculatorResultDTO>({
    queryKey: [
      'savings-metal-calculator',
      isDemoMode,
      calcNumericAmount,
      calcMetal,
      effectiveCalcPurity,
    ],
    enabled: calcNumericAmount > 0,
    queryFn: async () => {
      const emptyEstimate: MetalPurchaseCalculatorResultDTO = {
        amountInr: Math.round(calcNumericAmount * 100) / 100,
        metalType: calcMetal,
        purity: effectiveCalcPurity,
        rateSource: null,
        rateType: null,
        applicablePricePerGram: null,
        estimatedQuantityGrams: null,
        gstPercent: 3,
        gstAmountInr: 0,
        additionalChargesInr: 0,
        netMetalInvestmentInr: Math.round(calcNumericAmount * 100) / 100,
        estimatedTotalPayableInr: Math.round(calcNumericAmount * 100) / 100,
        isEstimate: true,
        dataAvailable: false,
        quoteTimestamp: null,
        disclaimer:
          'Authentic provider rates unavailable until IBJA or Augmont backend credentials are configured.',
      };
      if (isDemoMode) {
        try {
          return await metalRatesApi.calculatePublic({
            amountInr: Math.round(calcNumericAmount * 100) / 100,
            metalType: calcMetal,
            purity: effectiveCalcPurity,
            preferredRateType: 'BENCHMARK',
          });
        } catch {
          return emptyEstimate;
        }
      }
      try {
        const partnerCalc = await metalRatesApi.calculate({
          amountInr: Math.round(calcNumericAmount * 100) / 100,
          metalType: calcMetal,
          purity: effectiveCalcPurity,
          preferredRateType: 'BENCHMARK',
        });
        if (partnerCalc.dataAvailable) return partnerCalc;
        return await metalRatesApi.calculatePublic({
          amountInr: Math.round(calcNumericAmount * 100) / 100,
          metalType: calcMetal,
          purity: effectiveCalcPurity,
          preferredRateType: 'BENCHMARK',
        });
      } catch {
        try {
          return await metalRatesApi.calculatePublic({
            amountInr: Math.round(calcNumericAmount * 100) / 100,
            metalType: calcMetal,
            purity: effectiveCalcPurity,
            preferredRateType: 'BENCHMARK',
          });
        } catch {
          return emptyEstimate;
        }
      }
    },
    staleTime: 30_000,
  });

  const rates = ratesQuery.data;
  const analysis = analysisQuery.data;
  const calcResult = calcQuery.data;

  const latestUpdateIso =
    rates?.goldPerGram['999']?.publishedAt ??
    rates?.silver999PerGram?.publishedAt ??
    rates?.cache.cachedAt ??
    null;

  const chartData = useMemo(() => {
    if (!analysis?.history.length) return [];
    return analysis.history.map((pt) => ({
      time: new Date(pt.publishedAt).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        ...(selectedPeriod === 'TODAY'
          ? { hour: '2-digit', minute: '2-digit', hour12: true }
          : {}),
      }),
      price: pt.price,
      source: pt.source,
    }));
  }, [analysis?.history, selectedPeriod]);

  return (
    <section className="space-y-6" aria-label="Live Gold and Silver Rate System">
      {/* Section Header + Feed Status & IST Update Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#E94F37]">
            Automated Precious Metals Intelligence
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-extrabold font-display text-[#0F1412]">
            Gold &amp; Silver Rate Tracking &amp; Analyzer (INR)
          </h2>
          <p className="text-xs text-[#5A6A62] mt-0.5">
            Live Indian Spot:{' '}
            <a
              href="https://slnbullion.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#344E41] underline hover:text-[#E94F37]"
            >
              SLN Bullion (slnbullion.in)
            </a>{' '}
            • Verified Historical Trend: COMEX + USD/INR FX Parity (IST)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#DCE5DF] px-3.5 py-1.5 text-xs text-[#344E41] font-semibold">
            <Clock className="h-3.5 w-3.5 text-[#14452F]" />
            <span>Updated: {formatIstTimestamp(latestUpdateIso)}</span>
          </div>
          <button
            type="button"
            onClick={() => void ratesQuery.refetch()}
            disabled={ratesQuery.isFetching}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#344E41] px-4 py-1.5 text-xs font-bold text-[#F5F0E6] hover:bg-[#263B31] disabled:opacity-60 transition-colors"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${ratesQuery.isFetching ? 'animate-spin' : ''}`}
            />
            {ratesQuery.isFetching ? 'Refreshing...' : 'Refresh Cache'}
          </button>
        </div>
      </div>

      {/* Stale / Unconfigured Feed Warning Banner */}
      {!isDemoMode && rates?.cache.isStale && (
        <div className="rounded-2xl bg-[#FDF3F1] border border-[#E94F37]/35 px-4 py-3 flex items-start gap-2.5 text-xs text-[#4A5D52]">
          <AlertTriangle className="h-4 w-4 text-[#E94F37] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[#0F1412]">
              Authorized Market Feed Onboarding / Stale Rate Notice
            </p>
            <p className="mt-0.5">
              {rates.cache.staleReason ||
                'IBJA / Augmont credentials are not configured yet. Configure IBJA_API_TOKEN & IBJA_API_BASE_URL in backend/.env to ingest live benchmark updates.'}{' '}
              Previously persisted rates (if any) are retained cleanly with original
              IST timestamps rather than fabricating live prices.
            </p>
          </div>
        </div>
      )}

      {ratesQuery.isError && (
        <div className="rounded-2xl bg-[#FCE9E5] border border-[#E94F37]/40 px-4 py-3 text-xs font-semibold text-[#C93B25]">
          Unable to reach backend metal rates service right now. Displaying any
          retained cached snapshot.
        </div>
      )}

      {/* GOLD RATE CARD & SILVER RATE CARD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* GOLD RATE CARD */}
        <motion.div
          whileHover={{ y: -2 }}
          className="lg:col-span-7 rounded-3xl bg-[#344E41] text-[#F5F0E6] p-6 shadow-md border border-[#3F5E4F] space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0E6]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7ED957]">
                {rates?.goldPerGram['999']?.source === 'IBJA'
                  ? 'Authorized IBJA Benchmark • INR / Gram'
                  : rates?.goldPerGram['999']?.source === 'SLN_BULLION'
                    ? 'SLN Bullion Live Spot • INR / Gram'
                    : 'Live Market Spot • INR / Gram'}
              </span>
              <h3 className="mt-2 text-xl font-extrabold font-display">
                GOLD RATE CARD
              </h3>
              <p className="text-xs text-[#D8E0D8]">
                Per-gram INR rates across 24K, 22K, 18K &amp; 14K purities (excl.
                GST)
              </p>
            </div>
            <div className="sm:text-right text-[11px] text-[#D8E0D8] shrink-0">
              <p className="font-bold text-white">
                {rates?.goldPerGram['999']?.source === 'IBJA'
                  ? 'IBJA Active'
                  : rates?.goldPerGram['999']?.source === 'SLN_BULLION'
                    ? 'SLN Bullion Live'
                    : rates?.goldPerGram['999']?.source === 'MARKET_SPOT'
                      ? 'Live COMEX + FX Spot'
                      : 'Feed Pending'}
              </p>
              <p>{formatIstTimestamp(rates?.goldPerGram['999']?.publishedAt)}</p>
            </div>
          </div>

          {ratesQuery.isLoading ? (
            <div className="py-10 text-center text-xs text-[#D8E0D8]">
              Loading Gold rates...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {GOLD_PURITY_ROWS.map(({ purity, title, karat }) => {
                const rate = rates?.goldPerGram[purity];
                return (
                  <div
                    key={purity}
                    className="rounded-2xl bg-black/25 border border-white/10 p-4 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#F5F0E6]">{title}</span>
                      <span className="rounded-full bg-[#F5F0E6]/15 px-2 py-0.5 text-[10px] font-bold text-[#7ED957]">
                        {karat}
                      </span>
                    </div>
                    <div className="text-xl text-white">
                      <RateValueText rate={rate} unitSuffix="/ gram" />
                    </div>
                    <p className="text-[10px] text-white/60">
                      Source: {rate?.source ?? 'Pending Authorized Feed'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* SILVER RATE CARD */}
        <motion.div
          whileHover={{ y: -2 }}
          className="lg:col-span-5 rounded-3xl bg-[#F5F0E6] text-[#1D2D25] p-6 shadow-sm border border-[#DDD3C1] flex flex-col justify-between gap-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#344E41] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F5F0E6]">
                {isDemoMode
                  ? 'Demo Simulation • 999 Silver'
                  : '999 Fine Silver • INR'}
              </span>
              <h3 className="mt-2 text-xl font-extrabold font-display">
                SILVER RATE CARD
              </h3>
              <p className="text-xs text-[#5A6B61]">
                Distinct per-gram and per-kilogram units (never mixed)
              </p>
            </div>
          </div>

          {ratesQuery.isLoading ? (
            <div className="py-10 text-center text-xs text-[#5A6B61]">
              Loading Silver rates...
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-white border border-[#DDD3C1] p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#344E41]">
                    999 Silver (Per Gram)
                  </span>
                  <span className="rounded-full bg-[#EDF3EF] px-2 py-0.5 text-[10px] font-bold text-[#14452F]">
                    UNIT: GRAM
                  </span>
                </div>
                <div className="text-2xl text-[#0F1412]">
                  <RateValueText
                    rate={rates?.silver999PerGram}
                    unitSuffix="/ gram"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#DDD3C1] p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#344E41]">
                    Silver Per Kilogram
                  </span>
                  <span className="rounded-full bg-[#FCE9E5] px-2 py-0.5 text-[10px] font-bold text-[#E94F37]">
                    UNIT: 1 KG (1000g)
                  </span>
                </div>
                <div className="text-2xl text-[#0F1412]">
                  <RateValueText rate={rates?.silver999PerKg} unitSuffix="/ kg" />
                </div>
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#5A6B61] flex items-center gap-1.5">
            <Scale className="h-3.5 w-3.5 text-[#344E41]" />
            Last verified: {formatIstTimestamp(rates?.silver999PerGram?.publishedAt)}
          </p>
        </motion.div>
      </div>

      {/* Section 7: Market Benchmark Rate vs Actual Provider Buying & Sell-Back Price */}
      <EditorialCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold font-display text-[#0F1412]">
              Market Rate vs. Provider Buying &amp; Sell-Back Spread (24K Gold &amp;
              Silver)
            </h3>
            <p className="text-xs text-[#5A6A62]">
              Benchmark rates exclude GST and partner spread. Actual executable
              prices come exclusively from connected bullion providers.
            </p>
          </div>
          <span className="rounded-full bg-[#FDF3F1] border border-[#E94F37]/30 px-3 py-1 text-[11px] font-bold text-[#E94F37]">
            3% Bullion GST Applies on Purchase
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE5DF] p-4 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#344E41]">
              A. Market Benchmark Rate (IBJA)
            </p>
            <p className="text-lg font-extrabold font-display tabular-nums text-[#0F1412]">
              {rates?.comparison.gold24k.benchmark
                ? `${formatInr(rates.comparison.gold24k.benchmark.price)} / g (24K)`
                : 'Awaiting IBJA Token'}
            </p>
            <p className="text-xs text-[#5A6A62] tabular-nums">
              Silver 999:{' '}
              {rates?.comparison.silver999PerGram.benchmark
                ? `${formatInr(rates.comparison.silver999PerGram.benchmark.price)} / g`
                : 'Awaiting IBJA'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F5F0E6] border border-[#DDD3C1] p-4 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#344E41]">
              B. Actual Provider Purchase Price
            </p>
            <p className="text-lg font-extrabold font-display tabular-nums text-[#0F1412]">
              {rates?.comparison.gold24k.providerBuy
                ? `${formatInr(rates.comparison.gold24k.providerBuy.price)} / g + ${rates.comparison.gold24k.gstPercent ?? 3}% GST`
                : 'Connect Augmont Partner API'}
            </p>
            <p className="text-xs text-[#5A6B61] tabular-nums">
              Silver Buy:{' '}
              {rates?.comparison.silver999PerGram.providerBuy
                ? `${formatInr(rates.comparison.silver999PerGram.providerBuy.price)} / g + GST`
                : 'Provider Onboarding Req.'}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#DCE5DF] p-4 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E94F37]">
              C. Actual Provider Sell-Back &amp; Spread
            </p>
            <p className="text-lg font-extrabold font-display tabular-nums text-[#0F1412]">
              {rates?.comparison.gold24k.providerSell
                ? `${formatInr(rates.comparison.gold24k.providerSell.price)} / g`
                : 'Connect Augmont Partner API'}
            </p>
            <p className="text-xs text-[#5A6A62] tabular-nums">
              Gold Spread:{' '}
              {rates?.comparison.gold24k.spreadInr !== null &&
              rates?.comparison.gold24k.spreadInr !== undefined
                ? `${formatInr(rates.comparison.gold24k.spreadInr)} / g`
                : '—'}{' '}
              • Silver Sell:{' '}
              {rates?.comparison.silver999PerGram.providerSell
                ? `${formatInr(rates.comparison.silver999PerGram.providerSell.price)} / g`
                : '—'}
            </p>
          </div>
        </div>
      </EditorialCard>

      {/* Sections 5 & 6: Gold & Silver Rate Analyzer + Movement Indicators */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <EditorialCard className="lg:col-span-7 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold font-display text-[#0F1412] flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#344E41]" />
                Gold &amp; Silver Rate Analyzer
              </h3>
              <p className="text-xs text-[#5A6A62]">
                Verified historical price movement across timeframes (IST)
              </p>
            </div>

            {/* Asset Selector */}
            <select
              aria-label="Select metal and purity for rate analysis"
              value={`${selectedAsset.metalType}-${selectedAsset.purity}`}
              onChange={(e) => {
                const [metalType, purity] = e.target.value.split('-') as [
                  MetalType,
                  MetalPurity,
                ];
                const labelMap: Record<string, string> = {
                  'GOLD-999': '24K Gold (999)',
                  'GOLD-916': '22K Gold (916)',
                  'GOLD-750': '18K Gold (750)',
                  'GOLD-585': '14K Gold (585)',
                  'SILVER-999': '999 Silver (/g)',
                };
                setSelectedAsset({
                  metalType,
                  purity,
                  label: labelMap[e.target.value] || e.target.value,
                });
              }}
              className="h-9 py-1.5 leading-tight shrink-0 whitespace-nowrap rounded-full border border-[#DCE5DF] bg-[#F4F7F5] px-4 text-xs font-bold text-[#0F1412]"
            >
              <option value="GOLD-999">24K Gold (999)</option>
              <option value="GOLD-916">22K Gold (916)</option>
              <option value="GOLD-750">18K Gold (750)</option>
              <option value="GOLD-585">14K Gold (585)</option>
              <option value="SILVER-999">Silver 999 (Per Gram)</option>
            </select>
          </div>

          {/* Timeframe Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {PERIOD_OPTIONS.map((opt) => {
              const active = selectedPeriod === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedPeriod(opt.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-[#344E41] text-[#F5F0E6] border-[#344E41]'
                      : 'bg-white text-[#344E41] border-[#DCE5DF] hover:bg-[#F4F7F5]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Movement Indicator + Stats Strip */}
          {analysis?.dataAvailable && analysis.currentPrice !== null ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5F0E6] border border-[#DDD3C1] p-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A6B61]">
                    {selectedAsset.label} • {selectedPeriod} Movement
                  </p>
                  <p className="mt-1 text-2xl font-extrabold font-display tabular-nums text-[#0F1412]">
                    {formatInr(analysis.currentPrice)}{' '}
                    <span className="text-xs font-semibold text-[#5A6B61]">
                      / gram
                    </span>
                  </p>
                  <p className="text-[11px] text-[#5A6B61] mt-0.5">
                    Source: {analysis.source} • Latest:{' '}
                    {formatIstTimestamp(analysis.latestPublishedAt)}
                  </p>
                </div>

                {/* Accessible Green / Red / Neutral Movement Pill */}
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold border ${
                    analysis.direction === 'UP'
                      ? 'bg-[#E5F7DC] text-[#14452F] border-[#7ED957]/60'
                      : analysis.direction === 'DOWN'
                        ? 'bg-[#FCE9E5] text-[#C93B25] border-[#E94F37]/35'
                        : 'bg-white text-[#5A6B61] border-[#DDD3C1]'
                  }`}
                >
                  {analysis.direction === 'UP' ? (
                    <ArrowUpRight className="h-4 w-4" />
                  ) : analysis.direction === 'DOWN' ? (
                    <ArrowDownRight className="h-4 w-4" />
                  ) : (
                    <Minus className="h-4 w-4" />
                  )}
                  <span className="tabular-nums">
                    {analysis.direction === 'UP'
                      ? 'Upward'
                      : analysis.direction === 'DOWN'
                        ? 'Downward'
                        : 'No Significant Change'}{' '}
                    ({(analysis.absoluteChange ?? 0) >= 0 ? '+' : ''}
                    {formatInr(analysis.absoluteChange ?? 0)} /{' '}
                    {(analysis.percentChange ?? 0) >= 0 ? '+' : ''}
                    {analysis.percentChange ?? 0}%)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE5DF] p-3 min-w-0">
                  <p className="text-[#5A6A62]">Previous Ref</p>
                  <p className="mt-0.5 font-extrabold tabular-nums text-[#0F1412] break-words">
                    {formatInr(analysis.previousPrice ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE5DF] p-3 min-w-0">
                  <p className="text-[#5A6A62]">Period High</p>
                  <p className="mt-0.5 font-extrabold tabular-nums text-[#14452F] break-words">
                    {formatInr(analysis.highPrice ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE5DF] p-3 min-w-0">
                  <p className="text-[#5A6A62]">Period Low</p>
                  <p className="mt-0.5 font-extrabold tabular-nums text-[#E94F37] break-words">
                    {formatInr(analysis.lowPrice ?? 0)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE5DF] p-3 min-w-0">
                  <p className="text-[#5A6A62]">Period Average</p>
                  <p className="mt-0.5 font-extrabold tabular-nums text-[#0F1412] break-words">
                    {formatInr(analysis.averagePrice ?? 0)}
                  </p>
                </div>
              </div>

              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6ECE8" />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 11, fill: '#627369' }}
                    />
                    <YAxis
                      width={58}
                      domain={['auto', 'auto']}
                      tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                      tick={{ fontSize: 11, fill: '#627369' }}
                    />
                    <Tooltip
                      formatter={(v: number) => [formatInr(v), 'Rate (/g)']}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DCE5DF',
                        borderRadius: '16px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="#344E41"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#E94F37', strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE5DF] p-8 text-center space-y-2 text-xs text-[#5A6A62]">
              <ShieldAlert className="h-6 w-6 text-[#344E41] mx-auto" />
              <p className="font-bold text-[#0F1412]">
                No Historical Records Available Yet for {selectedAsset.label} (
                {selectedPeriod})
              </p>
              <p>
                Historical analytics populate strictly from authorized IBJA and
                Augmont database snapshots—we never fabricate historical rates or
                future price predictions.
              </p>
            </div>
          )}
        </EditorialCard>

        {/* Section 8: Interactive Savings Metal Calculator */}
        <EditorialCard className="lg:col-span-5 p-6 bg-[#FDFBF7] border-[#DDD3C1] space-y-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#344E41] text-[#F5F0E6] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              <Calculator className="h-3 w-3 text-[#7ED957]" />
              Estimate Only
            </span>
            <h3 className="mt-2 text-base font-extrabold font-display text-[#0F1412]">
              Precious Metal Savings Calculator
            </h3>
            <p className="text-xs text-[#5A6B61]">
              Calculate estimated Gold or Silver grams from your unspent savings
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="metal-calc-amount"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6B61] mb-1"
              >
                Investment Amount (INR)
              </label>
              <input
                id="metal-calc-amount"
                type="number"
                min="1"
                step="100"
                value={calcAmountInput}
                onChange={(e) => setCalcAmountInput(e.target.value)}
                className="w-full rounded-2xl border border-[#DDD3C1] bg-white px-4 py-2.5 text-base font-extrabold tabular-nums text-[#0F1412] focus:border-[#344E41] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6B61] mb-1">
                  Metal
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['GOLD', 'SILVER'] as MetalType[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCalcMetal(m)}
                      className={`rounded-xl py-2 text-xs font-bold border transition-colors ${
                        calcMetal === m
                          ? 'bg-[#344E41] text-[#F5F0E6] border-[#344E41]'
                          : 'bg-white text-[#344E41] border-[#DDD3C1]'
                      }`}
                    >
                      {m === 'GOLD' ? 'Gold' : 'Silver'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="metal-calc-purity"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6B61] mb-1"
                >
                  Purity
                </label>
                <select
                  id="metal-calc-purity"
                  disabled={calcMetal === 'SILVER'}
                  value={calcMetal === 'SILVER' ? '999' : calcGoldPurity}
                  onChange={(e) =>
                    setCalcGoldPurity(
                      e.target.value as '999' | '916' | '750' | '585'
                    )
                  }
                  className="w-full h-9 py-1.5 leading-tight rounded-xl border border-[#DDD3C1] bg-white px-3 text-xs font-bold text-[#0F1412] disabled:bg-[#F5F0E6]"
                >
                  {calcMetal === 'SILVER' ? (
                    <option value="999">999 Fine Silver</option>
                  ) : (
                    <>
                      <option value="999">24K (999)</option>
                      <option value="916">22K (916)</option>
                      <option value="750">18K (750)</option>
                      <option value="585">14K (585)</option>
                    </>
                  )}
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F5F0E6] border border-[#DDD3C1] p-4 space-y-2 text-xs">
            {calcQuery.isLoading ? (
              <p className="text-center py-4 text-[#5A6B61]">
                Computing estimate...
              </p>
            ) : calcResult?.dataAvailable ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5A6B61]">Applicable Rate (/g)</span>
                  <span className="font-bold tabular-nums text-[#0F1412] text-right whitespace-nowrap">
                    {formatInr(calcResult.applicablePricePerGram ?? 0)}{' '}
                    <span className="text-[10px] font-semibold text-[#5A6B61]">
                      ({calcResult.rateSource === 'DEMO_SIMULATION' ? 'Demo' : calcResult.rateSource})
                    </span>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A6B61]">
                    Net Metal Value (Excl. Tax)
                  </span>
                  <span className="font-bold tabular-nums text-[#0F1412]">
                    {formatInr(calcResult.netMetalInvestmentInr)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A6B61]">
                    Applicable GST ({calcResult.gstPercent}%)
                  </span>
                  <span className="font-bold tabular-nums text-[#E94F37]">
                    {formatInr(calcResult.gstAmountInr)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A6B61]">Additional Charges</span>
                  <span className="font-bold tabular-nums text-[#0F1412]">
                    {formatInr(calcResult.additionalChargesInr)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#DDD3C1] flex justify-between items-baseline">
                  <span className="font-bold text-[#344E41]">
                    Estimated Quantity
                  </span>
                  <span className="text-lg font-extrabold font-display tabular-nums text-[#14452F]">
                    {calcResult.estimatedQuantityGrams} grams
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-[#5A6B61]">
                  <span>Estimated Final Payable</span>
                  <span className="font-bold tabular-nums">
                    {formatInr(calcResult.estimatedTotalPayableInr)}
                  </span>
                </div>
                <p className="pt-1 text-[10px] text-[#5A6B61]">
                  {calcResult.disclaimer}
                </p>
              </>
            ) : (
              <div className="py-3 text-center text-[#5A6B61] space-y-1">
                <p className="font-bold text-[#0F1412]">Rate Unavailable</p>
                <p>
                  {calcResult?.disclaimer ||
                    'Authorize IBJA or Augmont API feed before computing executable estimates.'}
                </p>
              </div>
            )}
          </div>
        </EditorialCard>
      </div>
    </section>
  );
}
