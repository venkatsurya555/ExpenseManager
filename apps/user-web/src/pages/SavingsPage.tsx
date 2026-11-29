import type {
  GrowwTopStocksPayloadDTO,
  SavingsAllocationAmounts,
  SavingsAllocationMode,
  SavingsCategory,
  SavingsDashboardDTO,
  SavingsProviderStatusDTO,
  SavingsTransactionDTO,
  SavingsTransactionIntentInput,
  SavingsTransactionStatus,
  SmartSavingsStrategy,
} from '@expensemanager/shared';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  CandlestickChart,
  CheckCircle2,
  Coins,
  ExternalLink,
  Gem,
  Info,
  Landmark,
  Lock,
  Repeat,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedNumber } from '../components/ds/AnimatedNumber';
import {
  EditorialCard,
  PageTransition,
} from '../components/ds/MotionPrimitives';
import {
  GoldBullionIllustration,
  JarGoldIllustration,
  SilverIngotIllustration,
  StockPulseIllustration,
} from '../components/ds/SavingsIllustrations';
import { MetalRatesMonitorSection } from '../components/savings/MetalRatesMonitorSection';
import { SavingsInvestModal } from '../components/ui/SavingsInvestModal';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import {
  extractApiError,
  integrationsApi,
  savingsApi,
  stocksApi,
} from '../services/userApi';
import { formatCurrency, getCurrencySymbol } from '../utils/currency';

const CATEGORY_COLORS: Record<SavingsCategory, string> = {
  JAR_GOLD: '#344E41',
  GOLD: '#CA8A04',
  SILVER: '#64748B',
  STOCKS: '#7ED957',
};

const CATEGORY_LABELS: Record<SavingsCategory, string> = {
  JAR_GOLD: 'Jar Digital Gold',
  GOLD: 'Gold 24K (Augmont)',
  SILVER: 'Silver 999 (Augmont)',
  STOCKS: 'Stocks (Zerodha Kite)',
};

const STATUS_BADGE_CLASSES: Record<SavingsTransactionStatus, string> = {
  PENDING: 'bg-[#F5F0E6] text-[#344E41] border-[#DDD3C1]',
  PROCESSING: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40',
  SUCCESSFUL: 'bg-[#E5F7DC] text-[#14452F] border-[#7ED957]/60',
  FAILED: 'bg-[#FCE9E5] text-[#E94F37] border-[#E94F37]/35',
  REVERSED: 'bg-[#F4F7F5] text-[#5A6A62] border-[#DCE5DF]',
};

const STRATEGY_WEIGHTS: Record<
  SmartSavingsStrategy,
  Record<SavingsCategory, number>
> = {
  BALANCED: { JAR_GOLD: 0.2, GOLD: 0.2, SILVER: 0.2, STOCKS: 0.4 },
  CONSERVATIVE: { JAR_GOLD: 0.35, GOLD: 0.35, SILVER: 0.2, STOCKS: 0.1 },
  GROWTH: { JAR_GOLD: 0.15, GOLD: 0.15, SILVER: 0.1, STOCKS: 0.6 },
};

function computeLocalSmartSplit(
  amount: number,
  strategy: SmartSavingsStrategy
): SavingsAllocationAmounts {
  const totalCents = Math.round(Math.max(0, amount) * 100);
  if (totalCents === 0) {
    return { JAR_GOLD: 0, GOLD: 0, SILVER: 0, STOCKS: 0 };
  }
  const w = STRATEGY_WEIGHTS[strategy];
  const jar = Math.round(totalCents * w.JAR_GOLD);
  const gold = Math.round(totalCents * w.GOLD);
  const silver = Math.round(totalCents * w.SILVER);
  const stocks = Math.max(0, totalCents - jar - gold - silver);
  return {
    JAR_GOLD: jar / 100,
    GOLD: gold / 100,
    SILVER: silver / 100,
    STOCKS: stocks / 100,
  };
}

const DEMO_SAVINGS_STORAGE_PREFIX = 'em_demo_savings_v2_';

interface StoredDemoSavingsState {
  demoIncome: number;
  allocations: SavingsAllocationAmounts;
  allocMode: SavingsAllocationMode;
  smartStrategy: SmartSavingsStrategy;
  demoTxs: SavingsTransactionDTO[];
  demoBrokerConnected: boolean;
}

function getDemoSavingsKey(userId?: string | null): string {
  return `${DEMO_SAVINGS_STORAGE_PREFIX}${userId ?? 'guest'}`;
}

function loadStoredDemoSavingsState(
  userId?: string | null
): StoredDemoSavingsState | null {
  try {
    const raw = localStorage.getItem(getDemoSavingsKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDemoSavingsState>;
    if (!parsed.allocations || !Array.isArray(parsed.demoTxs)) return null;
    return {
      demoIncome: typeof parsed.demoIncome === 'number' ? parsed.demoIncome : 0,
      allocations: parsed.allocations,
      allocMode: parsed.allocMode ?? 'MANUAL',
      smartStrategy: parsed.smartStrategy ?? 'BALANCED',
      demoTxs: parsed.demoTxs,
      demoBrokerConnected: parsed.demoBrokerConnected ?? false,
    };
  } catch {
    return null;
  }
}

export function SavingsPage() {
  const { user, isDemoMode } = useAuth();
  const { currentBudget, currentMonthSpent, remainingBalance } = useFinance();
  const currency = currentBudget?.currency ?? user?.preferredCurrency ?? 'INR';
  const symbol = getCurrencySymbol(currency);

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const [liveDashboard, setLiveDashboard] = useState<SavingsDashboardDTO | null>(
    null
  );
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const growwStocksQuery = useQuery<GrowwTopStocksPayloadDTO | null>({
    queryKey: ['savings-groww-top10'],
    queryFn: async () => {
      try {
        return await stocksApi.getTopGroww(10);
      } catch {
        return null;
      }
    },
    staleTime: 180_000,
    refetchInterval: 300_000,
  });

  const initialDemoSavings = useMemo(
    () => (isDemoMode ? loadStoredDemoSavingsState(user?.id) : null),
    [isDemoMode, user?.id]
  );

  // Zero fake/preloaded data for fresh users; persisted strictly per user
  const [demoIncome, setDemoIncome] = useState(
    () => initialDemoSavings?.demoIncome ?? 0
  );
  const [demoTxs, setDemoTxs] = useState<SavingsTransactionDTO[]>(
    () => initialDemoSavings?.demoTxs ?? []
  );
  const [demoBrokerConnected, setDemoBrokerConnected] = useState(
    () => initialDemoSavings?.demoBrokerConnected ?? false
  );

  // Allocation controls state
  const [monthlyIncomeInput, setMonthlyIncomeInput] = useState(
    () => (initialDemoSavings?.demoIncome ? String(initialDemoSavings.demoIncome) : '')
  );
  const [allocations, setAllocations] = useState<SavingsAllocationAmounts>(
    () =>
      initialDemoSavings?.allocations ?? {
        JAR_GOLD: 0,
        GOLD: 0,
        SILVER: 0,
        STOCKS: 0,
      }
  );
  const [allocMode, setAllocMode] = useState<SavingsAllocationMode>(
    () => initialDemoSavings?.allocMode ?? 'MANUAL'
  );
  const [smartStrategy, setSmartStrategy] = useState<SmartSavingsStrategy>(
    () => initialDemoSavings?.smartStrategy ?? 'BALANCED'
  );
  const [hydratedSavingsKey, setHydratedSavingsKey] = useState(() =>
    getDemoSavingsKey(user?.id)
  );

  useEffect(() => {
    if (!isDemoMode) return;
    const key = getDemoSavingsKey(user?.id);
    const loaded = loadStoredDemoSavingsState(user?.id);
    setDemoIncome(loaded?.demoIncome ?? 0);
    setDemoTxs(loaded?.demoTxs ?? []);
    setDemoBrokerConnected(loaded?.demoBrokerConnected ?? false);
    setMonthlyIncomeInput(loaded?.demoIncome ? String(loaded.demoIncome) : '');
    setAllocations(
      loaded?.allocations ?? { JAR_GOLD: 0, GOLD: 0, SILVER: 0, STOCKS: 0 }
    );
    setAllocMode(loaded?.allocMode ?? 'MANUAL');
    setSmartStrategy(loaded?.smartStrategy ?? 'BALANCED');
    setHydratedSavingsKey(key);
  }, [isDemoMode, user?.id]);

  useEffect(() => {
    if (!isDemoMode || !user?.id) return;
    const key = getDemoSavingsKey(user.id);
    if (hydratedSavingsKey !== key) return;
    try {
      const payload: StoredDemoSavingsState = {
        demoIncome,
        allocations,
        allocMode,
        smartStrategy,
        demoTxs,
        demoBrokerConnected,
      };
      localStorage.setItem(key, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    isDemoMode,
    user?.id,
    hydratedSavingsKey,
    demoIncome,
    allocations,
    allocMode,
    smartStrategy,
    demoTxs,
    demoBrokerConnected,
  ]);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planSavedBanner, setPlanSavedBanner] = useState(false);

  // Filters & Modals
  const [txStatusFilter, setTxStatusFilter] = useState<
    'ALL' | SavingsTransactionStatus
  >('ALL');
  const [txCategoryFilter, setTxCategoryFilter] = useState<
    'ALL' | SavingsCategory
  >('ALL');
  const [selectedProvider, setSelectedProvider] =
    useState<SavingsProviderStatusDTO | null>(null);
  const [modalDefaultAmount, setModalDefaultAmount] = useState(0);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const loadLiveDashboard = useCallback(async () => {
    if (isDemoMode) return;
    setLoadingLive(true);
    setLiveError(null);
    try {
      const data = await savingsApi.getDashboard(month, year);
      setLiveDashboard(data);
      setAllocations(data.allocationPlan.allocations);
      setAllocMode(data.allocationPlan.mode);
      if (data.allocationPlan.smartStrategy) {
        setSmartStrategy(data.allocationPlan.smartStrategy);
      }
      if (data.monthlyIncome > 0) {
        setMonthlyIncomeInput(String(data.monthlyIncome));
      }
    } catch (err) {
      setLiveError(extractApiError(err));
    } finally {
      setLoadingLive(false);
    }
  }, [isDemoMode, month, year]);

  useEffect(() => {
    void loadLiveDashboard();
  }, [loadLiveDashboard]);

  const effectiveMonthlyBudget = isDemoMode
    ? (currentBudget?.totalLimit ?? 0)
    : (liveDashboard?.monthlyBudget ?? currentBudget?.totalLimit ?? 0);
  const effectiveExpenses = isDemoMode
    ? currentMonthSpent
    : (liveDashboard?.totalExpenses ?? currentMonthSpent);
  const effectiveUnspent = isDemoMode
    ? Math.max(0, remainingBalance)
    : (liveDashboard?.unspentBudget ?? Math.max(0, remainingBalance));
  const budgetAllocatedTotal = useMemo(
    () =>
      currentBudget?.totalAllocated ??
      (currentBudget?.categoryLimits.reduce((s, c) => s + c.limit, 0) ?? 0),
    [currentBudget]
  );
  const budgetUnallocatedTotal = useMemo(
    () =>
      currentBudget?.unallocatedAmount ??
      Math.max(0, effectiveMonthlyBudget - budgetAllocatedTotal),
    [currentBudget, effectiveMonthlyBudget, budgetAllocatedTotal]
  );

  // Providers list (honest ONBOARDING_REQUIRED status until official merchant credentials exist)
  const providersList: SavingsProviderStatusDTO[] = useMemo(() => {
    if (!isDemoMode && liveDashboard) {
      return liveDashboard.providers;
    }
    return [
      {
        provider: 'JAR',
        category: 'JAR_GOLD',
        displayName: 'Jar — Digital Gold Savings',
        regulatoryType: 'UNREGULATED_DIGITAL_METAL',
        integrationState: 'ONBOARDING_REQUIRED',
        requiresCommercialOnboarding: true,
        supportsSell: false,
        onboardingChecklist: [
          'Commercial partnership agreement with Jar Partner Team',
          'JAR_API_KEY, JAR_API_SECRET, JAR_BASE_URL configured on server',
        ],
        requiredEnvVars: ['JAR_API_KEY', 'JAR_API_SECRET', 'JAR_BASE_URL'],
        externalActionUrl: 'https://www.myjar.app/',
        externalActionLabel: 'Open Official Jar App',
        legalDisclaimer:
          'Jar official partner API credentials required for direct in-app purchases. No simulated transactions are executed.',
        liveQuote: {
          pricePerUnit: 0,
          unitLabel: 'INR / gram',
          purity: '24K 99.5% Gold',
          source: 'UNAVAILABLE',
        },
        userConnection: {
          isConnected: false,
        },
      },
      {
        provider: 'AUGMONT_GOLD',
        category: 'GOLD',
        displayName: 'Augmont — 24K Digital Gold',
        regulatoryType: 'UNREGULATED_DIGITAL_METAL',
        integrationState: 'ONBOARDING_REQUIRED',
        requiresCommercialOnboarding: true,
        supportsSell: false,
        onboardingChecklist: [
          'Complete KYB onboarding with Augmont Bullion Partner API',
          'AUGMONT_API_KEY, AUGMONT_API_SECRET, AUGMONT_BASE_URL configured',
        ],
        requiredEnvVars: [
          'AUGMONT_API_KEY',
          'AUGMONT_API_SECRET',
          'AUGMONT_BASE_URL',
        ],
        externalActionUrl: 'https://www.digigold.com/buygold',
        externalActionLabel: 'Buy Gold on DigiGold',
        legalDisclaimer:
          'Official bullion partner credentials required. You can use DigiGold directly via https://www.digigold.com/buygold.',
        liveQuote: {
          pricePerUnit: 0,
          unitLabel: 'INR / gram',
          purity: '24K 999 Purity Gold',
          source: 'UNAVAILABLE',
        },
        userConnection: {
          isConnected: false,
        },
      },
      {
        provider: 'AUGMONT_SILVER',
        category: 'SILVER',
        displayName: 'Augmont — 999 Fine Silver',
        regulatoryType: 'UNREGULATED_DIGITAL_METAL',
        integrationState: 'ONBOARDING_REQUIRED',
        requiresCommercialOnboarding: true,
        supportsSell: false,
        onboardingChecklist: [
          'Activate Silver SKU under Augmont Business API agreement',
        ],
        requiredEnvVars: [
          'AUGMONT_API_KEY',
          'AUGMONT_API_SECRET',
          'AUGMONT_BASE_URL',
        ],
        externalActionUrl: 'https://www.digigold.com/buysilver',
        externalActionLabel: 'Buy Silver on DigiGold',
        legalDisclaimer:
          'Official bullion partner credentials required. You can buy silver via DigiGold at https://www.digigold.com/buysilver.',
        liveQuote: {
          pricePerUnit: 0,
          unitLabel: 'INR / gram',
          purity: '999 Fine Silver',
          source: 'UNAVAILABLE',
        },
        userConnection: {
          isConnected: false,
        },
      },
      {
        provider: 'ZERODHA',
        category: 'STOCKS',
        displayName: 'Stocks & ETFs — Zerodha Kite Connect',
        regulatoryType: 'SEBI_REGULATED_BROKER',
        integrationState: demoBrokerConnected ? 'CONNECTED' : 'ONBOARDING_REQUIRED',
        requiresCommercialOnboarding: true,
        supportsSell: false,
        onboardingChecklist: [
          'Register Kite Connect app at developers.kite.trade',
          'Authenticate users exclusively via official OAuth (never store password/OTP/TOTP)',
        ],
        requiredEnvVars: [
          'ZERODHA_API_KEY',
          'ZERODHA_API_SECRET',
          'ZERODHA_REDIRECT_URL',
        ],
        externalActionUrl: 'https://kite.trade/docs/connect/v3/',
        externalActionLabel: 'Kite Connect Docs',
        legalDisclaimer:
          'Equity/ETF execution via SEBI-registered brokers requires Kite Connect API onboarding. Passwords, OTPs, and TOTP secrets are never requested or stored.',
        liveQuote: {
          pricePerUnit: 0,
          unitLabel: 'INR / ETF unit',
          source: 'UNAVAILABLE',
        },
        userConnection: {
          isConnected: demoBrokerConnected,
        },
      },
    ];
  }, [isDemoMode, liveDashboard, demoBrokerConnected]);

  // Holdings & Summary computation
  const demoComputedHoldings = useMemo(() => {
    const successful = demoTxs.filter((t) => t.status === 'SUCCESSFUL');
    const byCat = (['JAR_GOLD', 'GOLD', 'SILVER', 'STOCKS'] as SavingsCategory[]).map(
      (cat) => {
        const providerInfo = providersList.find((p) => p.category === cat)!;
        const catTxs = successful.filter((t) => t.category === cat);
        let bought = 0;
        let sold = 0;
        let units = 0;
        for (const tx of catTxs) {
          if (tx.type === 'BUY') {
            bought += tx.amount;
            units += tx.assetQuantity;
          } else {
            sold += tx.amount;
            units = Math.max(0, units - tx.assetQuantity);
          }
        }
        const investedAmount = Math.max(0, Math.round((bought - sold) * 100) / 100);
        const marketVal =
          Math.round(units * providerInfo.liveQuote.pricePerUnit * 100) / 100;
        const realizedPnl = Math.max(0, Math.round((sold - bought) * 100) / 100);
        const unrealizedPnl = Math.round((marketVal - investedAmount) * 100) / 100;
        return {
          category: cat,
          provider: providerInfo.provider,
          investedAmount,
          verifiedUnits: Number(units.toFixed(4)),
          unitLabel: (cat === 'STOCKS' ? 'UNITS' : 'GRAMS') as 'UNITS' | 'GRAMS',
          currentMarketValue: marketVal,
          realizedPnl,
          unrealizedPnl,
          withdrawableBalance: Math.round(sold * 100) / 100,
          marketPricingAvailable: true,
        };
      }
    );
    return byCat;
  }, [demoTxs, providersList]);

  const holdings = isDemoMode
    ? demoComputedHoldings
    : (liveDashboard?.categoryHoldings ?? []);

  const summary = useMemo(() => {
    if (!isDemoMode && liveDashboard) return liveDashboard.summary;
    const totalInvested = holdings.reduce((s, h) => s + h.investedAmount, 0);
    const totalMarketVal = holdings.reduce(
      (s, h) => s + (h.currentMarketValue ?? 0),
      0
    );
    const totalRealized = holdings.reduce((s, h) => s + h.realizedPnl, 0);
    const totalUnrealized = totalMarketVal - totalInvested;
    const totalWithdrawable = holdings.reduce(
      (s, h) => s + h.withdrawableBalance,
      0
    );
    const totalGoldGrams = holdings
      .filter((h) => h.category === 'JAR_GOLD' || h.category === 'GOLD')
      .reduce((s, h) => s + h.verifiedUnits, 0);
    const totalSilverGrams =
      holdings.find((h) => h.category === 'SILVER')?.verifiedUnits ?? 0;
    const stockPortfolioValue =
      holdings.find((h) => h.category === 'STOCKS')?.currentMarketValue ?? 0;
    const monthlySavings = demoTxs
      .filter((tx) => {
        const d = new Date(tx.createdAt);
        return (
          tx.status === 'SUCCESSFUL' &&
          tx.type === 'BUY' &&
          d.getMonth() + 1 === month &&
          d.getFullYear() === year
        );
      })
      .reduce((s, t) => s + t.amount, 0);

    return {
      totalAmountSaved: totalInvested,
      totalGoldGrams: Number(totalGoldGrams.toFixed(4)),
      totalSilverGrams: Number(totalSilverGrams.toFixed(4)),
      stockPortfolioValue,
      monthlySavings,
      totalInvestedAmount: totalInvested,
      totalCurrentMarketValue: totalMarketVal,
      totalRealizedPnl: totalRealized,
      totalUnrealizedPnl: totalUnrealized,
      totalWithdrawableBalance: totalWithdrawable,
    };
  }, [isDemoMode, liveDashboard, holdings, demoTxs, month, year]);

  const totalAllocated =
    allocations.JAR_GOLD +
    allocations.GOLD +
    allocations.SILVER +
    allocations.STOCKS;
  const remainingUnallocated = Math.max(0, effectiveUnspent - totalAllocated);
  const allocationOverBudget =
    effectiveUnspent > 0 && totalAllocated > effectiveUnspent;

  const transactions = useMemo(() => {
    const base = isDemoMode
      ? demoTxs
      : (liveDashboard?.recentTransactions ?? []);
    return base.filter((t) => {
      if (txStatusFilter !== 'ALL' && t.status !== txStatusFilter) return false;
      if (txCategoryFilter !== 'ALL' && t.category !== txCategoryFilter)
        return false;
      return true;
    });
  }, [isDemoMode, demoTxs, liveDashboard, txStatusFilter, txCategoryFilter]);

  const allocationPieData = useMemo(() => {
    return (['JAR_GOLD', 'GOLD', 'SILVER', 'STOCKS'] as SavingsCategory[]).map(
      (cat) => {
        const holding = holdings.find((h) => h.category === cat);
        const value =
          holding && holding.investedAmount > 0
            ? holding.investedAmount
            : allocations[cat];
        return {
          category: cat,
          name: CATEGORY_LABELS[cat],
          value: Math.round(value * 100) / 100,
          color: CATEGORY_COLORS[cat],
        };
      }
    );
  }, [holdings, allocations]);

  const growthSeries = useMemo(() => {
    if (!isDemoMode && liveDashboard) {
      return liveDashboard.growthTimeline;
    }
    const sorted = [...demoTxs]
      .filter((t) => t.status === 'SUCCESSFUL')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    let running = 0;
    return sorted.map((t) => {
      running += t.type === 'BUY' ? t.amount : -t.amount;
      const marketApprox = Math.round(running * 1.042 * 100) / 100;
      return {
        label: new Date(t.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
        invested: Math.max(0, Math.round(running * 100) / 100),
        marketValue: marketApprox,
      };
    });
  }, [isDemoMode, liveDashboard, demoTxs]);

  const handleApplySmartSuggestion = async (strategy: SmartSavingsStrategy) => {
    setSmartStrategy(strategy);
    setAllocMode('SMART_SUGGESTED');
    if (isDemoMode) {
      setAllocations(computeLocalSmartSplit(effectiveUnspent, strategy));
      return;
    }
    try {
      const res = await savingsApi.getSmartSuggestion(
        strategy,
        month,
        year,
        effectiveUnspent
      );
      setAllocations(res.allocations);
    } catch {
      setAllocations(computeLocalSmartSplit(effectiveUnspent, strategy));
    }
  };

  const handleAllocationInput = (cat: SavingsCategory, rawVal: string) => {
    const val = Math.max(0, Math.round((Number(rawVal) || 0) * 100) / 100);
    setAllocMode('MANUAL');
    setAllocations((prev) => ({ ...prev, [cat]: val }));
  };

  const handleSaveAllocation = async () => {
    if (allocationOverBudget) return;
    setSavingPlan(true);
    try {
      const incomeNum = Math.max(0, Number(monthlyIncomeInput) || 0);
      if (isDemoMode) {
        setDemoIncome(incomeNum);
      } else {
        await savingsApi.saveAllocationPlan({
          month,
          year,
          monthlyIncome: incomeNum,
          allocations,
          mode: allocMode,
          smartStrategy:
            allocMode === 'SMART_SUGGESTED' ? smartStrategy : undefined,
        });
        await loadLiveDashboard();
      }
      setPlanSavedBanner(true);
      setTimeout(() => setPlanSavedBanner(false), 3000);
    } catch (err) {
      setLiveError(extractApiError(err));
    } finally {
      setSavingPlan(false);
    }
  };

  const openInvestModal = (
    providerInfo: SavingsProviderStatusDTO,
    defaultAmt?: number
  ) => {
    setSelectedProvider(providerInfo);
    setModalDefaultAmount(
      defaultAmt && defaultAmt > 0
        ? defaultAmt
        : allocations[providerInfo.category] || Math.max(0, effectiveUnspent)
    );
  };

  const handleExecuteTransaction = async (input: SavingsTransactionIntentInput) => {
    if (!isDemoMode) {
      const created = await savingsApi.initiateTransaction(input);
      setActionBanner(
        `Order ${created.providerReferenceId} submitted with status ${created.status}. Holdings update once verified by ${created.provider}.`
      );
      await loadLiveDashboard();
      return;
    }

    // Demo paper simulation with honest PENDING -> PROCESSING -> SUCCESSFUL asynchronous transition
    const id = `demo-sav-${crypto.randomUUID().slice(0, 8)}`;
    const provRef = `DEMO-${input.provider}-${Math.floor(10000 + Math.random() * 90000)}`;
    const nowIso = new Date().toISOString();
    const provInfo = providersList.find((p) => p.provider === input.provider)!;
    const price = provInfo.liveQuote.pricePerUnit || 1;
    const qty = Number((input.amount / price).toFixed(4));

    const pendingTx: SavingsTransactionDTO = {
      id,
      userId: user?.id ?? 'demo-user',
      provider: input.provider,
      category: input.category,
      type: input.type,
      amount: input.amount,
      currency,
      assetQuantity: qty,
      unitLabel: input.category === 'STOCKS' ? 'UNITS' : 'GRAMS',
      pricePerUnit: price,
      idempotencyKey: input.idempotencyKey,
      status: 'PENDING',
      providerReferenceId: provRef,
      consentConfirmedAt: nowIso,
      riskAcknowledgedAt: nowIso,
      executionChannel: 'DEMO_SIMULATION',
      statusReason: 'Demo paper order queued for webhook verification',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setDemoTxs((prev) => {
      if (prev.some((t) => t.idempotencyKey === input.idempotencyKey)) {
        return prev;
      }
      return [pendingTx, ...prev];
    });
    setActionBanner(
      `Demo Paper Order ${provRef} queued (PENDING) — simulating async verification...`
    );

    setTimeout(() => {
      setDemoTxs((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                status: 'PROCESSING',
                statusReason: 'Provider verifying rate lock...',
                updatedAt: new Date().toISOString(),
              }
            : t
        )
      );
    }, 650);

    setTimeout(() => {
      setDemoTxs((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                status: 'SUCCESSFUL',
                statusReason: 'Demo webhook verification completed',
                updatedAt: new Date().toISOString(),
              }
            : t
        )
      );
      setActionBanner(
        `Demo Paper Order ${provRef} confirmed SUCCESSFUL and added to sandbox portfolio.`
      );
    }, 1500);
  };

  const handleZerodhaOAuthAction = async () => {
    if (isDemoMode) {
      setDemoBrokerConnected((v) => !v);
      setActionBanner(
        demoBrokerConnected
          ? 'Disconnected Demo Zerodha Kite OAuth session.'
          : 'Connected Demo Zerodha Kite OAuth session (No password/OTP stored).'
      );
      return;
    }
    try {
      const { loginUrl } = await integrationsApi.startZerodhaOAuth();
      window.open(loginUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setLiveError(extractApiError(err));
    }
  };

  return (
    <PageTransition className="space-y-6 pb-20 lg:pb-8">
      {/* Mode Banner: Clear Separation Between Demo Paper Sandbox and Live Integrations */}
      {isDemoMode ? (
        <div className="rounded-3xl bg-[#344E41] text-[#F5F0E6] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#588157]/40 shadow-sm">
          <div className="flex items-center gap-2.5 text-xs">
            <Sparkles className="h-4 w-4 text-[#7ED957] shrink-0" />
            <span>
              <strong>Demo Sandbox Mode:</strong> Quotes and holdings below are{' '}
              <em>illustrative paper data</em> so you can test the 12-step flow.
              Real investments require live partner onboarding &amp; explicit
              consent.
            </span>
          </div>
          <span className="self-start sm:self-auto shrink-0 whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-[#7ED957]">
            No Real Money Moved
          </span>
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-[#DCE5DF] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#344E41]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#14452F] shrink-0" />
            <span>
              <strong>Live Compliance Guard Active:</strong> Transactions only
              execute via verified server-side partner APIs and never mark
              successful without provider confirmation.
            </span>
          </div>
          {loadingLive && (
            <span className="text-[#627369] font-semibold">Syncing...</span>
          )}
        </div>
      )}

      {liveError && (
        <div className="rounded-2xl bg-[#FCE9E5] border border-[#E94F37]/40 p-3.5 text-xs font-semibold text-[#C93B25]">
          {liveError}
        </div>
      )}

      {actionBanner && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-[#E5F7DC] border border-[#7ED957]/60 px-4 py-3 text-xs font-semibold text-[#14452F] flex items-center justify-between gap-3"
        >
          <span>{actionBanner}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="text-[#14452F]/70 hover:text-[#14452F] font-bold"
          >
            Dismiss
          </button>
        </motion.div>
      )}

      {/* Hero Savings Overview Section */}
      <EditorialCard variant="forest" className="relative overflow-hidden p-6 sm:p-8">
        <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0E6]/15 border border-[#F5F0E6]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#7ED957]">
              <Coins className="h-3.5 w-3.5" />
              Savings &amp; Wealth Engine
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display tracking-tight text-[#F5F0E6]">
              Make Your Unspent Money Work Towards Your Future.
            </h1>
            <p className="text-sm text-[#DCECE3] max-w-2xl">
              Track Money → Identify Unspent Budget → Allocate Manually or via Smart
              Split → Invest Only With Your Explicit Consent.
            </p>

            {/* Real Budget & Savings Connection Strip */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="min-w-0 rounded-2xl bg-black/25 border border-white/10 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  Monthly Spending Limit
                </p>
                <p className="mt-1 text-base sm:text-lg font-extrabold tabular-nums text-[#F5F0E6] break-words">
                  {formatCurrency(effectiveMonthlyBudget, currency)}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-black/25 border border-white/10 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  Allocated Budget
                </p>
                <p className="mt-1 text-base sm:text-lg font-extrabold tabular-nums text-[#F5F0E6] break-words">
                  {formatCurrency(budgetAllocatedTotal, currency)}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-black/25 border border-white/10 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  Unallocated Buffer
                </p>
                <p className="mt-1 text-base sm:text-lg font-extrabold tabular-nums text-[#C8E6C9] break-words">
                  {formatCurrency(budgetUnallocatedTotal, currency)}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-black/25 border border-white/10 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  Actual Expenses
                </p>
                <p className="mt-1 text-base sm:text-lg font-extrabold tabular-nums text-[#FCA5A5] break-words">
                  {formatCurrency(effectiveExpenses, currency)}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-[#7ED957] text-[#0F1412] p-3.5 sm:col-span-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider">
                  Remaining Budget Available for Voluntary Savings
                </p>
                <p className="mt-1 text-base sm:text-lg font-extrabold tabular-nums break-words">
                  <AnimatedNumber
                    value={effectiveUnspent}
                    formatter={(v) => formatCurrency(v, currency)}
                  />
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <Link
                to="/gold-silver"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#F5F0E6] text-[#344E41] px-4 py-2 text-xs font-extrabold hover:bg-white transition shadow-xs"
              >
                <Gem className="h-3.5 w-3.5" />
                Explore DigiGold &amp; Silver
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/stocks"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#F5F0E6] text-[#344E41] px-4 py-2 text-xs font-extrabold hover:bg-white transition shadow-xs"
              >
                <CandlestickChart className="h-3.5 w-3.5" />
                Top 10 Stocks (Groww)
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <a
                href="https://www.digigold.com/sip"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#F5F0E6]/35 bg-white/10 text-[#F5F0E6] px-4 py-2 text-xs font-extrabold hover:bg-white/20 transition"
              >
                <Repeat className="h-3.5 w-3.5 text-[#7ED957]" />
                Explore Gold &amp; Silver SIP
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Right Panel: Strict Separation of Cash Saved vs Market Valuation */}
          <div className="lg:col-span-5 min-w-0 rounded-3xl bg-[#F5F0E6] text-[#1D2D25] p-5 space-y-3.5 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#344E41]">
                Portfolio Financial Ledger
              </p>
              <span className="rounded-full bg-[#344E41] text-[#F5F0E6] px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                Verified Only
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="min-w-0 rounded-2xl bg-white border border-[#DDD3C1] p-3.5">
                <p className="text-[10px] font-semibold uppercase text-[#5A6B61]">
                  Invested Amount
                </p>
                <p className="mt-1 text-base sm:text-lg font-extrabold font-display text-[#0F1412] tabular-nums break-words">
                  <AnimatedNumber
                    value={summary.totalInvestedAmount}
                    formatter={(v) => formatCurrency(v, currency)}
                  />
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-white border border-[#DDD3C1] p-3.5">
                <p className="text-[10px] font-semibold uppercase text-[#5A6B61]">
                  Current Market Value
                </p>
                <p className="mt-1 text-base sm:text-lg font-extrabold font-display text-[#14452F] tabular-nums break-words">
                  {summary.totalCurrentMarketValue !== null
                    ? formatCurrency(summary.totalCurrentMarketValue, currency)
                    : 'Awaiting Quote'}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-white border border-[#DDD3C1] p-3.5">
                <p className="text-[10px] font-semibold uppercase text-[#5A6B61]">
                  Unrealized P&amp;L
                </p>
                <p
                  className={`mt-1 text-sm font-bold tabular-nums break-words ${
                    (summary.totalUnrealizedPnl ?? 0) >= 0
                      ? 'text-[#14452F]'
                      : 'text-[#E94F37]'
                  }`}
                >
                  {summary.totalUnrealizedPnl !== null
                    ? `${summary.totalUnrealizedPnl >= 0 ? '+' : ''}${formatCurrency(summary.totalUnrealizedPnl, currency)}`
                    : '—'}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-white border border-[#DDD3C1] p-3.5">
                <p className="text-[10px] font-semibold uppercase text-[#5A6B61]">
                  Realized / Withdrawable
                </p>
                <p className="mt-1 text-sm font-bold text-[#0F1412] tabular-nums break-words">
                  {formatCurrency(summary.totalRealizedPnl, currency)} /{' '}
                  {formatCurrency(summary.totalWithdrawableBalance, currency)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] pt-1 text-[#5A6B61]">
              <span>
                Gold: <strong>{summary.totalGoldGrams}g</strong> • Silver:{' '}
                <strong>{summary.totalSilverGrams}g</strong>
              </span>
              <span>Unrealized appreciation ≠ cash</span>
            </div>
          </div>
        </div>
      </EditorialCard>

      {/* Smart Savings Allocation Workbench */}
      <EditorialCard className="p-6 space-y-5 border-[#DDD3C1] bg-[#FDFBF7]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#E94F37]">
              Smart Savings Allocator
            </p>
            <h2 className="text-lg font-extrabold font-display text-[#1D2D25]">
              Allocate Your {formatCurrency(effectiveUnspent, currency)} Unspent Budget
            </h2>
            <p className="text-xs text-[#5A6B61] mt-0.5">
              Customize manually or preview a smart split. Money is never invested
              automatically without your explicit confirmation.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A6B61] mr-1 whitespace-nowrap">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Suggest:
            </span>
            {(['BALANCED', 'CONSERVATIVE', 'GROWTH'] as SmartSavingsStrategy[]).map(
              (strat) => (
                <button
                  key={strat}
                  type="button"
                  onClick={() => void handleApplySmartSuggestion(strat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                    allocMode === 'SMART_SUGGESTED' && smartStrategy === strat
                      ? 'bg-[#344E41] text-[#F5F0E6] border-[#344E41]'
                      : 'bg-white text-[#344E41] border-[#DDD3C1] hover:bg-[#F5F0E6]'
                  }`}
                >
                  {strat.charAt(0) + strat.slice(1).toLowerCase()}
                </button>
              )
            )}
          </div>
        </div>

        {/* Income Reference + Live Split Progress Meter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center rounded-2xl bg-[#F5F0E6] border border-[#DDD3C1] p-4">
          <div className="md:col-span-4">
            <label
              htmlFor="savings-monthly-income"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6B61] mb-1"
            >
              Monthly Income Reference ({symbol})
            </label>
            <input
              id="savings-monthly-income"
              type="number"
              min="0"
              step="100"
              value={monthlyIncomeInput}
              onChange={(e) => setMonthlyIncomeInput(e.target.value)}
              className="w-full rounded-xl border border-[#DDD3C1] bg-white px-3.5 py-2 text-sm font-bold tabular-nums text-[#0F1412] focus:border-[#344E41] focus:outline-none"
            />
          </div>

          <div className="md:col-span-8 space-y-2">
            <div className="flex flex-wrap items-center justify-between text-xs">
              <span className="font-semibold text-[#344E41]">
                Allocated:{' '}
                <strong className="tabular-nums">
                  {formatCurrency(totalAllocated, currency)}
                </strong>
              </span>
              <span
                className={`font-bold tabular-nums ${
                  allocationOverBudget ? 'text-[#E94F37]' : 'text-[#14452F]'
                }`}
              >
                {allocationOverBudget
                  ? `Exceeds unspent budget by ${formatCurrency(
                      totalAllocated - effectiveUnspent,
                      currency
                    )}`
                  : `Remaining Unallocated: ${formatCurrency(
                      remainingUnallocated,
                      currency
                    )}`}
              </span>
            </div>

            <div className="h-3.5 w-full rounded-full bg-white border border-[#DDD3C1] overflow-hidden flex">
              {(['JAR_GOLD', 'GOLD', 'SILVER', 'STOCKS'] as SavingsCategory[]).map(
                (cat) => {
                  const pct =
                    effectiveUnspent > 0
                      ? Math.min(100, (allocations[cat] / effectiveUnspent) * 100)
                      : 0;
                  return (
                    <motion.div
                      key={cat}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.4 }}
                      style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                      title={`${CATEGORY_LABELS[cat]}: ${pct.toFixed(1)}%`}
                    />
                  );
                }
              )}
            </div>
          </div>
        </div>

        {/* 4 Category Allocation Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['JAR_GOLD', 'GOLD', 'SILVER', 'STOCKS'] as SavingsCategory[]).map(
            (cat) => {
              const pct =
                totalAllocated > 0
                  ? Math.round((allocations[cat] / totalAllocated) * 100)
                  : 0;
              return (
                <div
                  key={cat}
                  className="rounded-2xl bg-white border border-[#DDD3C1] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F1412]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                      />
                      {CATEGORY_LABELS[cat]}
                    </span>
                    <span className="text-[11px] font-extrabold text-[#344E41] tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    aria-label={`${CATEGORY_LABELS[cat]} allocation`}
                    value={allocations[cat]}
                    onChange={(e) => handleAllocationInput(cat, e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5DF] bg-[#F4F7F5] px-3 py-2 text-sm font-bold tabular-nums text-[#0F1412] focus:border-[#344E41] focus:bg-white focus:outline-none"
                  />
                </div>
              );
            }
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#5A6B61]">
            <Lock className="h-3.5 w-3.5 text-[#344E41]" />
            <span>
              Saving an allocation plan records your intent—individual investments
              still require explicit order confirmation below.
            </span>
          </div>

          <div className="flex items-center gap-3">
            {planSavedBanner && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#14452F] bg-[#E5F7DC] px-3 py-1.5 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Plan Saved
              </span>
            )}
            <button
              type="button"
              disabled={savingPlan || allocationOverBudget}
              onClick={() => void handleSaveAllocation()}
              className="rounded-full bg-[#344E41] px-5 py-2.5 text-xs font-bold text-[#F5F0E6] hover:bg-[#263B31] disabled:opacity-45 transition-colors"
            >
              {savingPlan ? 'Saving Plan...' : 'Save Allocation Plan'}
            </button>
          </div>
        </div>
      </EditorialCard>

      {/* Automated Live Gold & Silver Rate Tracking, Analysis & Calculator */}
      <MetalRatesMonitorSection
        isDemoMode={isDemoMode}
        defaultCalcAmount={effectiveUnspent > 0 ? effectiveUnspent : 0}
      />

      {/* Four Visually Distinct Asset Category Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-extrabold font-display text-[#0F1412]">
              Investment Options &amp; Partner Connections
            </h2>
            <p className="text-xs text-[#627369]">
              Choose a category to review pricing, onboarding requirements, and
              authorize an order.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* A. JAR — DIGITAL GOLD SAVINGS */}
          {(() => {
            const p = providersList.find((x) => x.provider === 'JAR')!;
            const h = holdings.find((x) => x.category === 'JAR_GOLD');
            return (
              <motion.div
                whileHover={{ y: -3 }}
                className="rounded-3xl bg-[#344E41] text-[#F5F0E6] p-6 shadow-md border border-[#3F5E4F] flex flex-col justify-between gap-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#F5F0E6]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7ED957]">
                        Partner App • Digital Gold
                      </span>
                      <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-bold">
                        {p.integrationState}
                      </span>
                    </div>
                    <h3 className="text-xl font-extrabold font-display">
                      Jar — Digital Gold Savings
                    </h3>
                    <p className="text-xs text-[#D8E0D8]">
                      Micro-save in 24K vaulted digital gold via official Jar
                      merchant integration or external Jar launch.
                    </p>
                  </div>
                  <JarGoldIllustration />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-black/20 border border-white/10 p-3.5 text-xs">
                  <div className="min-w-0">
                    <p className="text-white/65">Gold Price</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {p.liveQuote.pricePerUnit > 0
                        ? `${formatCurrency(p.liveQuote.pricePerUnit, currency)}/g`
                        : 'Partner Quote'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-white/65">Gold Holdings</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {h?.verifiedUnits ?? 0} g
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-white/65">Invested</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {formatCurrency(h?.investedAmount ?? 0, currency)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  {p.externalActionUrl && (
                    <a
                      href={p.externalActionUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/20 px-4 py-2 text-xs font-semibold text-[#F5F0E6] hover:bg-white/20 transition-colors"
                    >
                      Open Official Jar
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openInvestModal(p, allocations.JAR_GOLD)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#7ED957] px-5 py-2 text-xs font-extrabold text-[#0F1412] hover:bg-[#6EC948] transition-colors"
                  >
                    Buy / Sell Jar Gold
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })()}

          {/* B. GOLD INVESTMENT (AUGMONT 24K) */}
          {(() => {
            const p = providersList.find((x) => x.provider === 'AUGMONT_GOLD')!;
            const h = holdings.find((x) => x.category === 'GOLD');
            return (
              <motion.div
                whileHover={{ y: -3 }}
                className="rounded-3xl bg-[#F5F0E6] text-[#1D2D25] p-6 shadow-sm border border-[#DDD3C1] flex flex-col justify-between gap-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#92400E]">
                        24K 999 Purity Bullion
                      </span>
                      <span className="rounded-full bg-white border border-[#DDD3C1] px-2.5 py-0.5 text-[10px] font-bold text-[#344E41]">
                        {p.integrationState}
                      </span>
                    </div>
                    <h3 className="text-xl font-extrabold font-display">
                      Gold Investment (Augmont)
                    </h3>
                    <p className="text-xs text-[#5A6B61]">
                      Institutional-grade 24K physical-backed bullion subject to
                      Augmont merchant onboarding.
                    </p>
                  </div>
                  <GoldBullionIllustration />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-white border border-[#DDD3C1] p-3.5 text-xs">
                  <div className="min-w-0">
                    <p className="text-[#5A6B61]">24K Spot Rate</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {p.liveQuote.pricePerUnit > 0
                        ? `${formatCurrency(p.liveQuote.pricePerUnit, currency)}/g`
                        : 'Onboarding Req.'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[#5A6B61]">Gold Held</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {h?.verifiedUnits ?? 0} g
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[#5A6B61]">Invested</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {formatCurrency(h?.investedAmount ?? 0, currency)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <span className="text-[11px] font-semibold text-[#5A6B61]">
                    Planned Split: {formatCurrency(allocations.GOLD, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openInvestModal(p, allocations.GOLD)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#344E41] px-5 py-2 text-xs font-extrabold text-[#F5F0E6] hover:bg-[#263B31] transition-colors"
                  >
                    Buy / Sell 24K Gold
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })()}

          {/* C. SILVER INVESTMENT (AUGMONT 999) */}
          {(() => {
            const p = providersList.find(
              (x) => x.provider === 'AUGMONT_SILVER'
            )!;
            const h = holdings.find((x) => x.category === 'SILVER');
            return (
              <motion.div
                whileHover={{ y: -3 }}
                className="rounded-3xl bg-white text-[#0F1412] p-6 shadow-sm border border-[#DCE5DF] flex flex-col justify-between gap-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#EDF3EF] border border-[#DCE5DF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#344E41]">
                        999 Fine Silver Bullion
                      </span>
                      <span className="rounded-full bg-[#F4F7F5] border border-[#DCE5DF] px-2.5 py-0.5 text-[10px] font-bold text-[#5A6A62]">
                        {p.integrationState}
                      </span>
                    </div>
                    <h3 className="text-xl font-extrabold font-display">
                      Silver Investment (Augmont)
                    </h3>
                    <p className="text-xs text-[#5A6A62]">
                      Accessible precious-metal diversification in 999 purity
                      silver via onboarded bullion partner.
                    </p>
                  </div>
                  <SilverIngotIllustration />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DF] p-3.5 text-xs">
                  <div className="min-w-0">
                    <p className="text-[#5A6A62]">Silver Rate</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {p.liveQuote.pricePerUnit > 0
                        ? `${formatCurrency(p.liveQuote.pricePerUnit, currency)}/g`
                        : 'Onboarding Req.'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[#5A6A62]">Silver Held</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {h?.verifiedUnits ?? 0} g
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[#5A6A62]">Invested</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {formatCurrency(h?.investedAmount ?? 0, currency)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <span className="text-[11px] font-semibold text-[#5A6A62]">
                    Planned Split: {formatCurrency(allocations.SILVER, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openInvestModal(p, allocations.SILVER)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1412] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#14452F] transition-colors"
                  >
                    Buy / Sell Silver
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#7ED957]" />
                  </button>
                </div>
              </motion.div>
            );
          })()}

          {/* D. STOCK MARKET INVESTMENT — ZERODHA KITE CONNECT */}
          {(() => {
            const p = providersList.find((x) => x.provider === 'ZERODHA')!;
            const h = holdings.find((x) => x.category === 'STOCKS');
            return (
              <motion.div
                whileHover={{ y: -3 }}
                className="rounded-3xl emerald-stripes-bg text-white p-6 shadow-md border border-[#14452F] relative overflow-hidden flex flex-col justify-between gap-5"
              >
                <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#7ED957] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0F1412]">
                        SEBI-Regulated • OAuth Only
                      </span>
                      <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-[10px] font-bold text-[#DCECE3]">
                        {p.userConnection.isConnected
                          ? p.userConnection.accountLabel || 'CONNECTED'
                          : p.integrationState}
                      </span>
                    </div>
                    <h3 className="text-xl font-extrabold font-display">
                      Stocks &amp; ETFs (Zerodha Kite)
                    </h3>
                    <p className="text-xs text-[#CDE0D5]">
                      Connect via official Kite Connect OAuth. We never ask for
                      or store passwords, OTPs, or TOTP secrets.
                    </p>
                  </div>
                  <StockPulseIllustration />
                </div>

                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-black/25 border border-white/15 p-3.5 text-xs">
                  <div className="min-w-0">
                    <p className="text-white/70">Holdings Units</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {h?.verifiedUnits ?? 0} units
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-white/70">Portfolio Val</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {h?.currentMarketValue !== null &&
                      h?.currentMarketValue !== undefined
                        ? formatCurrency(h.currentMarketValue, currency)
                        : 'Connect OAuth'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-white/70">Invested</p>
                    <p className="mt-0.5 font-extrabold tabular-nums break-words">
                      {formatCurrency(h?.investedAmount ?? 0, currency)}
                    </p>
                  </div>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleZerodhaOAuthAction()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
                  >
                    <Landmark className="h-3.5 w-3.5 text-[#7ED957]" />
                    {p.userConnection.isConnected
                      ? 'Disconnect Broker'
                      : 'Connect Kite OAuth'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openInvestModal(p, allocations.STOCKS)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#E94F37] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#C93B25] transition-colors"
                  >
                    Review Equity Order
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })()}
        </div>
      </div>

      {/* Portfolio Visualizations: Asset Allocation + Growth + Price Movement */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <EditorialCard className="lg:col-span-5 p-6">
          <h2 className="text-base font-bold font-display text-[#0F1412]">
            Asset Allocation Split
          </h2>
          <p className="text-xs text-[#627369] mb-3">
            Distribution across your four investment categories
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={allocationPieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={44}
                  outerRadius={76}
                  paddingAngle={2}
                >
                  {allocationPieData.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => formatCurrency(v, currency)}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DCE5DF',
                    borderRadius: '16px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5">
            {allocationPieData.map((item) => (
              <div
                key={item.category}
                className="flex items-center justify-between text-xs"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[#0F1412]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-bold tabular-nums text-[#344E41]">
                  {formatCurrency(item.value, currency)}
                </span>
              </div>
            ))}
          </div>
        </EditorialCard>

        <EditorialCard className="lg:col-span-7 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold font-display text-[#0F1412] flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#14452F]" />
                Savings Growth &amp; Market Trend
              </h2>
              <p className="text-xs text-[#627369]">
                Cumulative verified savings contributions over time
              </p>
            </div>
            {isDemoMode && (
              <span className="rounded-full bg-[#F5F0E6] border border-[#DDD3C1] px-2.5 py-0.5 text-[10px] font-bold text-[#344E41]">
                Demo Curve
              </span>
            )}
          </div>
          <div className="h-64">
            {growthSeries.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#627369] px-4">
                <Info className="h-6 w-6 text-[#344E41] mb-2" />
                No verified successful savings contributions yet. Once a
                partner-confirmed investment settles, your cumulative growth
                appears here.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthSeries}>
                  <defs>
                    <linearGradient
                      id="savingsGrowthGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#344E41" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#7ED957" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6ECE8" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#627369' }}
                  />
                  <YAxis
                    width={46}
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                    }
                    tick={{ fontSize: 11, fill: '#627369' }}
                  />
                  <Tooltip
                    formatter={(v: number) => formatCurrency(v, currency)}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DCE5DF',
                      borderRadius: '16px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="invested"
                    name="Invested Cash"
                    stroke="#344E41"
                    strokeWidth={2.5}
                    fill="url(#savingsGrowthGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </EditorialCard>
      </div>


      {/* Top 10 Stocks to Invest (Groww Top Volume) */}
      <EditorialCard className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#344E41]">
              Groww Markets • Top Volume Column
            </p>
            <h2 className="text-base sm:text-lg font-extrabold font-display text-[#0F1412]">
              Top 10 Stocks to Invest via Groww
            </h2>
            <p className="text-xs text-[#627369]">
              Live NSE/BSE top-volume equities from Groww. Click Buy on Groww to open any stock directly in the Groww app or website.
            </p>
          </div>
          <Link
            to="/stocks"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#344E41] px-4 py-2 text-xs font-bold text-[#F5F0E6] hover:bg-[#14452F] transition shrink-0"
          >
            <CandlestickChart className="h-3.5 w-3.5 text-[#7ED957]" />
            Open Full Stocks View
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {growwStocksQuery.data?.stocks?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F5F0E6] text-[#344E41] uppercase">
                  <th className="py-2.5 px-3 rounded-l-xl">#</th>
                  <th className="py-2.5 px-3">Company</th>
                  <th className="py-2.5 px-3 text-right">Live Price</th>
                  <th className="py-2.5 px-3 text-right">1D Change</th>
                  <th className="py-2.5 px-3 text-right rounded-r-xl">Buy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EF]">
                {growwStocksQuery.data.stocks.slice(0, 10).map((stock) => {
                  const isUp = stock.dayChange >= 0;
                  return (
                    <tr key={stock.isin || stock.searchId}>
                      <td className="py-2.5 px-3 font-bold text-[#344E41] tabular-nums">
                        {stock.rank}
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-bold text-[#0F1412]">
                          {stock.companyName}
                        </p>
                        <p className="text-[11px] font-mono text-[#627369]">
                          {stock.nseScriptCode || stock.bseScriptCode}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold tabular-nums text-[#0F1412]">
                        ₹{stock.ltp.toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        <span
                          className={`font-bold ${
                            isUp ? 'text-[#14452F]' : 'text-[#E94F37]'
                          }`}
                        >
                          {isUp ? '+' : ''}
                          {stock.dayChangePercent.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <a
                          href={stock.growwBuyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#344E41] px-3 py-1 text-[11px] font-bold text-[#F5F0E6] hover:bg-[#14452F] transition"
                        >
                          Buy on Groww
                          <ExternalLink className="h-3 w-3 text-[#7ED957]" />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[#627369]">
            Loading live Groww Top 10 stocks...
          </p>
        )}
      </EditorialCard>

      {/* Savings Transaction System Ledger */}
      <EditorialCard className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold font-display text-[#0F1412]">
              Savings &amp; Investment Transactions
            </h2>
            <p className="text-xs text-[#627369]">
              Idempotency-protected investment ledger updated strictly from
              verified provider status/webhooks.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={txCategoryFilter}
              onChange={(e) =>
                setTxCategoryFilter(
                  e.target.value as 'ALL' | SavingsCategory
                )
              }
              aria-label="Filter transactions by category"
              className="h-9 py-1.5 leading-tight rounded-full border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 text-xs font-semibold text-[#0F1412]"
            >
              <option value="ALL">All Categories</option>
              <option value="JAR_GOLD">Jar Digital Gold</option>
              <option value="GOLD">Gold 24K</option>
              <option value="SILVER">Silver 999</option>
              <option value="STOCKS">Stocks</option>
            </select>
            <select
              value={txStatusFilter}
              onChange={(e) =>
                setTxStatusFilter(
                  e.target.value as 'ALL' | SavingsTransactionStatus
                )
              }
              aria-label="Filter transactions by status"
              className="h-9 py-1.5 leading-tight rounded-full border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 text-xs font-semibold text-[#0F1412]"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="PROCESSING">Processing</option>
              <option value="SUCCESSFUL">Successful</option>
              <option value="FAILED">Failed</option>
              <option value="REVERSED">Reversed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EDF3EF] text-[#14452F] uppercase">
              <tr>
                <th className="py-3 px-4 rounded-l-xl">Date &amp; Ref ID</th>
                <th className="py-3 px-4">Category &amp; Provider</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Quantity</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4 rounded-r-xl">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF3EF]">
              {transactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-[#627369] font-medium"
                  >
                    No savings transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F4F7F5]/70">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-[#0F1412]">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </p>
                      <p className="font-mono text-[11px] text-[#627369]">
                        {tx.providerReferenceId}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#0F1412]">
                        {CATEGORY_LABELS[tx.category]}
                      </p>
                      <p className="text-[11px] text-[#627369]">
                        {tx.provider} • {tx.executionChannel}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`font-bold ${
                          tx.type === 'BUY'
                            ? 'text-[#14452F]'
                            : 'text-[#E94F37]'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold text-[#0F1412]">
                      {tx.assetQuantity} {tx.unitLabel.toLowerCase()}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-extrabold text-[#0F1412]">
                      {formatCurrency(tx.amount, tx.currency)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGE_CLASSES[tx.status]}`}
                      >
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </EditorialCard>

      {/* Regulatory & Non-Advisory Disclosures */}
      <div className="rounded-3xl bg-[#FDF3F1] border border-[#E94F37]/30 p-5 flex items-start gap-3 text-xs text-[#4A5D52]">
        <AlertTriangle className="h-5 w-5 text-[#E94F37] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-[#0F1412]">
            Regulatory Compliance &amp; Non-Advisory Disclosure
          </p>
          <p>
            Digital Gold and Silver products (via Jar or bullion partners such
            as Augmont) are not SEBI-regulated securities and carry different
            investor protections from listed equity/ETFs accessed via
            SEBI-registered brokers (Zerodha Kite Connect). Market values
            fluctuate and past performance does not guarantee future returns.
            ExpenseManager does not provide personalized investment advice or
            execute automatic transfers without explicit user confirmation.
          </p>
        </div>
      </div>

      {/* Consent-Gated Investment Review Modal */}
      <SavingsInvestModal
        isOpen={Boolean(selectedProvider)}
        onClose={() => setSelectedProvider(null)}
        providerStatus={selectedProvider}
        currency={currency}
        defaultAmount={modalDefaultAmount}
        maxSuggestedAmount={effectiveUnspent}
        isDemoMode={isDemoMode}
        onExecuteTransaction={handleExecuteTransaction}
        onStartZerodhaOAuth={handleZerodhaOAuthAction}
      />
    </PageTransition>
  );
}
