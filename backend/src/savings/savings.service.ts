import {
  SAVINGS_CATEGORIES,
  type CurrencyCode,
  type SavingsAllocationAmounts,
  type SavingsAllocationInput,
  type SavingsCategory,
  type SavingsDashboardDTO,
  type SavingsHoldingSummaryDTO,
  type SavingsProvider,
  type SavingsProviderStatusDTO,
  type SavingsTransactionIntentInput,
  type SmartSavingsStrategy,
} from '@expensemanager/shared';
import crypto from 'node:crypto';
import {
  assertAugmontConfigured,
  getAugmontGoldProviderStatus,
  getAugmontSilverProviderStatus,
} from '../integrations/augmont/augmont.service.js';
import {
  assertJarConfigured,
  getJarProviderStatus,
} from '../integrations/jar/jar.service.js';
import {
  assertZerodhaReadyForOrder,
  getZerodhaProviderStatus,
} from '../integrations/zerodha/zerodha.service.js';
import { getDataStore } from '../services/dataStore.js';
import { AppError } from '../utils/AppError.js';
import { toCents, fromCents } from '../utils/money.js';

const roundMoney = (amount: number): number => fromCents(toCents(amount));

const CATEGORY_PROVIDER_MAP: Record<SavingsCategory, SavingsProvider> = {
  JAR_GOLD: 'JAR',
  GOLD: 'AUGMONT_GOLD',
  SILVER: 'AUGMONT_SILVER',
  STOCKS: 'ZERODHA',
};

const STRATEGY_WEIGHTS: Record<
  SmartSavingsStrategy,
  Record<SavingsCategory, number>
> = {
  // Matches spec example: ₹5,000 -> 1k Jar (20%), 1k Gold (20%), 1k Silver (20%), 2k Stocks (40%)
  BALANCED: { JAR_GOLD: 0.2, GOLD: 0.2, SILVER: 0.2, STOCKS: 0.4 },
  CONSERVATIVE: { JAR_GOLD: 0.35, GOLD: 0.35, SILVER: 0.2, STOCKS: 0.1 },
  GROWTH: { JAR_GOLD: 0.15, GOLD: 0.15, SILVER: 0.1, STOCKS: 0.6 },
};

export function calculateSmartAllocations(
  availableAmount: number,
  strategy: SmartSavingsStrategy = 'BALANCED'
): SavingsAllocationAmounts {
  const totalCents = toCents(Math.max(0, availableAmount));
  if (totalCents === 0) {
    return { JAR_GOLD: 0, GOLD: 0, SILVER: 0, STOCKS: 0 };
  }

  const w = STRATEGY_WEIGHTS[strategy];
  const jar = Math.round(totalCents * w.JAR_GOLD);
  const gold = Math.round(totalCents * w.GOLD);
  const silver = Math.round(totalCents * w.SILVER);
  const stocks = Math.max(0, totalCents - jar - gold - silver);

  return {
    JAR_GOLD: fromCents(jar),
    GOLD: fromCents(gold),
    SILVER: fromCents(silver),
    STOCKS: fromCents(stocks),
  };
}

export async function getMonthlyUnspentSummary(
  userId: string,
  month: number,
  year: number,
  preferredCurrency: CurrencyCode
) {
  const store = getDataStore();
  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0)).toISOString();
  const endDate = new Date(
    Date.UTC(year, month, 0, 23, 59, 59, 999)
  ).toISOString();

  const [budget, expensesRes] = await Promise.all([
    store.findUserBudgetForMonth(userId, month, year),
    store.listUserExpenses(
      userId,
      { startDate, endDate },
      { skip: 0, limit: 1000 }
    ),
  ]);

  const monthlyBudget = budget?.totalLimit ?? 0;
  const currency = budget?.currency ?? preferredCurrency;
  const totalExpenses = roundMoney(
    expensesRes.items.reduce((sum, exp) => sum + exp.amount, 0)
  );
  const unspentBudget = roundMoney(Math.max(0, monthlyBudget - totalExpenses));

  return {
    currency,
    monthlyBudget,
    totalExpenses,
    unspentBudget,
  };
}

export async function getSavingsDashboard(
  userId: string,
  month: number,
  year: number,
  preferredCurrency: CurrencyCode
): Promise<SavingsDashboardDTO> {
  const store = getDataStore();
  const [budgetSummary, existingPlan, transactions, connections] =
    await Promise.all([
      getMonthlyUnspentSummary(userId, month, year, preferredCurrency),
      store.findSavingsAllocationForMonth(userId, month, year),
      store.listUserSavingsTransactions(userId),
      store.listUserProviderConnections(userId),
    ]);

  const zerodhaConn = connections.find((c) => c.provider === 'ZERODHA');
  const providers: SavingsProviderStatusDTO[] = [
    getJarProviderStatus(),
    getAugmontGoldProviderStatus(),
    getAugmontSilverProviderStatus(),
    getZerodhaProviderStatus(zerodhaConn),
  ];

  const allocationPlan = existingPlan
    ? {
        ...existingPlan,
        monthlyBudget: budgetSummary.monthlyBudget,
        totalExpenses: budgetSummary.totalExpenses,
        unspentBudget: budgetSummary.unspentBudget,
      }
    : {
        id: 'unsaved-plan',
        userId,
        month,
        year,
        currency: budgetSummary.currency,
        monthlyIncome: 0,
        monthlyBudget: budgetSummary.monthlyBudget,
        totalExpenses: budgetSummary.totalExpenses,
        unspentBudget: budgetSummary.unspentBudget,
        allocations: { JAR_GOLD: 0, GOLD: 0, SILVER: 0, STOCKS: 0 },
        mode: 'MANUAL' as const,
        updatedAt: new Date().toISOString(),
      };

  const totalAllocated = roundMoney(
    allocationPlan.allocations.JAR_GOLD +
      allocationPlan.allocations.GOLD +
      allocationPlan.allocations.SILVER +
      allocationPlan.allocations.STOCKS
  );
  const remainingUnallocated = roundMoney(
    Math.max(0, budgetSummary.unspentBudget - totalAllocated)
  );

  // Only verified SUCCESSFUL transactions accrue holdings or cash savings
  const successfulTxs = transactions.filter((t) => t.status === 'SUCCESSFUL');

  const categoryHoldings: SavingsHoldingSummaryDTO[] = SAVINGS_CATEGORIES.map(
    (category) => {
      const provider = CATEGORY_PROVIDER_MAP[category];
      const providerInfo = providers.find((p) => p.provider === provider);
      const catTxs = successfulTxs.filter((t) => t.category === category);

      let boughtAmount = 0;
      let soldProceeds = 0;
      let netUnits = 0;

      for (const tx of catTxs) {
        if (tx.type === 'BUY') {
          boughtAmount += tx.amount;
          netUnits += tx.assetQuantity;
        } else {
          soldProceeds += tx.amount;
          netUnits = Math.max(0, netUnits - tx.assetQuantity);
        }
      }

      const investedAmount = roundMoney(Math.max(0, boughtAmount - soldProceeds));
      const quoteAvailable = providerInfo?.liveQuote.source === 'PROVIDER_API';
      const quotePrice = quoteAvailable ? providerInfo!.liveQuote.pricePerUnit : 0;
      const currentMarketValue =
        quoteAvailable && quotePrice > 0
          ? roundMoney(netUnits * quotePrice)
          : null;
      const realizedPnl = roundMoney(soldProceeds > boughtAmount ? soldProceeds - boughtAmount : 0);
      const unrealizedPnl =
        currentMarketValue !== null
          ? roundMoney(currentMarketValue - investedAmount)
          : null;

      return {
        category,
        provider,
        investedAmount,
        verifiedUnits: Number(netUnits.toFixed(4)),
        unitLabel: category === 'STOCKS' ? 'UNITS' : 'GRAMS',
        currentMarketValue,
        realizedPnl,
        unrealizedPnl,
        withdrawableBalance: roundMoney(soldProceeds),
        marketPricingAvailable: Boolean(quoteAvailable),
      };
    }
  );

  const totalInvestedAmount = roundMoney(
    categoryHoldings.reduce((s, h) => s + h.investedAmount, 0)
  );
  const totalGoldGrams = Number(
    categoryHoldings
      .filter((h) => h.category === 'JAR_GOLD' || h.category === 'GOLD')
      .reduce((s, h) => s + h.verifiedUnits, 0)
      .toFixed(4)
  );
  const totalSilverGrams = Number(
    (
      categoryHoldings.find((h) => h.category === 'SILVER')?.verifiedUnits ?? 0
    ).toFixed(4)
  );
  const stockHolding = categoryHoldings.find((h) => h.category === 'STOCKS');
  const stockPortfolioValue = stockHolding?.currentMarketValue ?? null;

  const monthlySavings = roundMoney(
    successfulTxs
      .filter((tx) => {
        const d = new Date(tx.createdAt);
        return (
          tx.type === 'BUY' &&
          d.getUTCMonth() + 1 === month &&
          d.getUTCFullYear() === year
        );
      })
      .reduce((s, t) => s + t.amount, 0)
  );

  const anyMarketAvailable = categoryHoldings.every(
    (h) => h.marketPricingAvailable || h.verifiedUnits === 0
  );
  const totalCurrentMarketValue = anyMarketAvailable
    ? roundMoney(
        categoryHoldings.reduce(
          (s, h) => s + (h.currentMarketValue ?? 0),
          0
        )
      )
    : null;
  const totalRealizedPnl = roundMoney(
    categoryHoldings.reduce((s, h) => s + h.realizedPnl, 0)
  );
  const totalUnrealizedPnl =
    totalCurrentMarketValue !== null
      ? roundMoney(totalCurrentMarketValue - totalInvestedAmount)
      : null;
  const totalWithdrawableBalance = roundMoney(
    categoryHoldings.reduce((s, h) => s + h.withdrawableBalance, 0)
  );

  return {
    month,
    year,
    currency: budgetSummary.currency,
    monthlyIncome: allocationPlan.monthlyIncome,
    monthlyBudget: budgetSummary.monthlyBudget,
    totalExpenses: budgetSummary.totalExpenses,
    unspentBudget: budgetSummary.unspentBudget,
    totalAllocated,
    remainingUnallocated,
    allocationPlan,
    summary: {
      totalAmountSaved: totalInvestedAmount,
      totalGoldGrams,
      totalSilverGrams,
      stockPortfolioValue,
      monthlySavings,
      totalInvestedAmount,
      totalCurrentMarketValue,
      totalRealizedPnl,
      totalUnrealizedPnl,
      totalWithdrawableBalance,
    },
    categoryHoldings,
    providers,
    recentTransactions: transactions.slice(0, 25),
    growthTimeline: buildGrowthTimeline(successfulTxs),
  };
}

function buildGrowthTimeline(
  successfulTxs: Array<{
    type: 'BUY' | 'SELL';
    amount: number;
    createdAt: string;
  }>
) {
  const map = new Map<string, number>();
  let running = 0;
  const sorted = [...successfulTxs].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
  for (const tx of sorted) {
    running = roundMoney(
      Math.max(0, running + (tx.type === 'BUY' ? tx.amount : -tx.amount))
    );
    const label = new Date(tx.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    map.set(label, running);
  }
  return Array.from(map.entries()).map(([label, invested]) => ({
    label,
    invested,
    marketValue: null,
  }));
}

export async function saveUserAllocationPlan(
  userId: string,
  userName: string,
  preferredCurrency: CurrencyCode,
  input: SavingsAllocationInput
) {
  const store = getDataStore();
  const budgetSummary = await getMonthlyUnspentSummary(
    userId,
    input.month,
    input.year,
    preferredCurrency
  );

  const requestedTotal = roundMoney(
    input.allocations.JAR_GOLD +
      input.allocations.GOLD +
      input.allocations.SILVER +
      input.allocations.STOCKS
  );

  if (budgetSummary.unspentBudget > 0 && requestedTotal > budgetSummary.unspentBudget) {
    throw new AppError(
      400,
      'ALLOCATION_EXCEEDS_UNSPENT_BUDGET',
      `Allocated total (${requestedTotal}) exceeds unspent budget (${budgetSummary.unspentBudget}). Adjust allocations within remaining capacity.`
    );
  }

  const saved = await store.upsertSavingsAllocation({
    userId,
    month: input.month,
    year: input.year,
    currency: budgetSummary.currency,
    monthlyIncome: input.monthlyIncome ?? 0,
    monthlyBudget: budgetSummary.monthlyBudget,
    totalExpenses: budgetSummary.totalExpenses,
    unspentBudget: budgetSummary.unspentBudget,
    allocations: input.allocations,
    mode: input.mode,
    smartStrategy: input.smartStrategy,
  });

  await store.createActivityLog({
    adminId: userId,
    adminName: userName,
    action: 'SAVINGS_ALLOCATION_UPDATED',
    targetType: 'SAVINGS',
    targetId: saved.id,
    details: `Saved ${input.mode} monthly savings allocation plan totaling ${requestedTotal} ${budgetSummary.currency}`,
  });

  return saved;
}

export async function initiateVerifiedInvestmentTransaction(
  userId: string,
  userName: string,
  preferredCurrency: CurrencyCode,
  input: SavingsTransactionIntentInput
) {
  const expectedProvider = CATEGORY_PROVIDER_MAP[input.category];
  if (expectedProvider !== input.provider) {
    throw new AppError(
      400,
      'PROVIDER_CATEGORY_MISMATCH',
      `Provider ${input.provider} cannot be used for category ${input.category}`
    );
  }

  const store = getDataStore();

  // Duplicate transaction protection using caller-supplied idempotency key
  const existing = await store.findSavingsTransactionByIdempotencyKey(
    userId,
    input.idempotencyKey
  );
  if (existing) {
    return existing;
  }

  const connections = await store.listUserProviderConnections(userId);
  const zerodhaConn = connections.find((c) => c.provider === 'ZERODHA');

  // Strict server-side provider onboarding gate — never fake success if unconfigured
  if (input.provider === 'JAR') {
    assertJarConfigured();
  } else if (
    input.provider === 'AUGMONT_GOLD' ||
    input.provider === 'AUGMONT_SILVER'
  ) {
    assertAugmontConfigured();
  } else if (input.provider === 'ZERODHA') {
    assertZerodhaReadyForOrder(zerodhaConn);
  }

  // Never mark a transaction SUCCESSFUL when user clicks a button — always start in PENDING
  // until confirmed by provider webhook or verified provider transaction-status API.
  const nowIso = new Date().toISOString();
  const tx = await store.createSavingsTransaction({
    userId,
    provider: input.provider,
    category: input.category,
    type: input.type,
    amount: input.amount,
    currency: preferredCurrency,
    assetQuantity: input.assetQuantity ?? 0,
    unitLabel: input.category === 'STOCKS' ? 'UNITS' : 'GRAMS',
    pricePerUnit: 0,
    idempotencyKey: input.idempotencyKey,
    status: 'PENDING',
    providerReferenceId: `prov_${crypto.randomUUID()}`,
    consentConfirmedAt: nowIso,
    riskAcknowledgedAt: nowIso,
    executionChannel: 'PARTNER_API',
    statusReason: 'Awaiting provider order execution and webhook confirmation',
  });

  await store.createActivityLog({
    adminId: userId,
    adminName: userName,
    action: 'SAVINGS_INTENT_CREATED',
    targetType: 'SAVINGS',
    targetId: tx.id,
    details: `Initiated ${tx.type} intent for ${tx.amount} ${tx.currency} via ${tx.provider} (ref: ${tx.providerReferenceId}, status: PENDING)`,
  });

  return tx;
}
