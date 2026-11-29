import type {
  BudgetAlertLevel,
  CurrencyCode,
  FeedbackStatus,
  FeedbackType,
  MetalAnalysisPeriod,
  MetalPurity,
  MetalRateSource,
  MetalRateType,
  MetalRateUnit,
  MetalType,
  PaymentMethod,
  ProviderConnectionStatus,
  SavingsAllocationMode,
  SavingsCategory,
  SavingsProvider,
  SavingsTransactionStatus,
  SavingsTransactionType,
  SmartSavingsStrategy,
  UserRole,
  UserStatus,
} from '../constants/index.js';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface UserProfile {
  id: string;
  firebaseUid: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  preferredCurrency: CurrencyCode;
  monthlyReminderEnabled: boolean;
  onboardingCompleted?: boolean;
  monthlySpendingLimit?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  isDefault: boolean;
  isActive: boolean;
  userId: string | null;
}

export interface ExpenseDTO {
  id: string;
  userId: string;
  categoryId: string;
  categoryName?: string;
  categoryColor?: string;
  amount: number;
  currency: CurrencyCode;
  description: string;
  transactionDate: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetDTO {
  id: string;
  userId: string;
  month: number;
  year: number;
  currency: CurrencyCode;
  totalLimit: number;
  categoryLimits: Array<{ categoryId: string; limit: number }>;
  totalAllocated?: number;
  unallocatedAmount?: number;
  alertsSent: BudgetAlertLevel[];
  createdAt: string;
  updatedAt: string;
}

export interface DigiGoldIntegrationStatusDTO {
  provider: 'DIGIGOLD';
  configured: boolean;
  status: 'ACTIVE' | 'ONBOARDING_REQUIRED';
  buyGoldUrl: string;
  buySilverUrl: string;
  sipUrl: string;
  mainUrl: string;
  jewellersProgramUrl: string;
  goldQuote: PreciousMetalRateDTO | null;
  silverQuote: PreciousMetalRateDTO | null;
  taxPercent: number | null;
  lastUpdatedAt: string | null;
  onboardingChecklist: string[];
  requiredEnvVars: string[];
  disclaimer: string;
}

export interface GrowwStockQuoteDTO {
  rank: number;
  isin: string;
  companyName: string;
  companyShortName: string;
  searchId: string;
  nseScriptCode: string;
  bseScriptCode: string;
  logoUrl: string;
  ltp: number;
  previousClose: number;
  dayChange: number;
  dayChangePercent: number;
  yearHigh: number;
  yearLow: number;
  marketCapCr: number;
  tag?: string;
  growwBuyUrl: string;
}

export interface GrowwTopStocksPayloadDTO {
  source: 'GROWW';
  sourceUrl: string;
  timezone: 'Asia/Kolkata';
  fetchedAt: string;
  totalAvailable: number;
  stocks: GrowwStockQuoteDTO[];
}

export interface FeedbackDTO {
  id: string;
  userId: string;
  type: FeedbackType;
  subject: string;
  message: string;
  status: FeedbackStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsAllocationAmounts {
  JAR_GOLD: number;
  GOLD: number;
  SILVER: number;
  STOCKS: number;
}

export interface SavingsAllocationPlanDTO {
  id: string;
  userId: string;
  month: number;
  year: number;
  currency: CurrencyCode;
  monthlyIncome: number;
  monthlyBudget: number;
  totalExpenses: number;
  unspentBudget: number;
  allocations: SavingsAllocationAmounts;
  mode: SavingsAllocationMode;
  smartStrategy?: SmartSavingsStrategy;
  updatedAt: string;
}

export interface SavingsTransactionDTO {
  id: string;
  userId: string;
  provider: SavingsProvider;
  category: SavingsCategory;
  type: SavingsTransactionType;
  amount: number;
  currency: CurrencyCode;
  assetQuantity: number;
  unitLabel: 'INR' | 'GRAMS' | 'UNITS';
  pricePerUnit: number;
  idempotencyKey: string;
  status: SavingsTransactionStatus;
  providerReferenceId: string;
  consentConfirmedAt: string;
  riskAcknowledgedAt: string;
  executionChannel: 'PARTNER_API' | 'DEMO_SIMULATION';
  statusReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsProviderStatusDTO {
  provider: SavingsProvider;
  category: SavingsCategory;
  displayName: string;
  regulatoryType: 'UNREGULATED_DIGITAL_METAL' | 'SEBI_REGULATED_BROKER';
  integrationState: ProviderConnectionStatus;
  requiresCommercialOnboarding: boolean;
  supportsSell: boolean;
  onboardingChecklist: string[];
  requiredEnvVars: string[];
  externalActionUrl?: string;
  externalActionLabel?: string;
  legalDisclaimer: string;
  liveQuote: {
    pricePerUnit: number;
    unitLabel: string;
    purity?: string;
    source: 'PROVIDER_API' | 'UNAVAILABLE';
    asOf?: string;
  };
  userConnection: {
    isConnected: boolean;
    accountLabel?: string;
    connectedAt?: string;
  };
}

export interface SavingsHoldingSummaryDTO {
  category: SavingsCategory;
  provider: SavingsProvider;
  investedAmount: number;
  verifiedUnits: number;
  unitLabel: 'GRAMS' | 'UNITS';
  currentMarketValue: number | null;
  realizedPnl: number;
  unrealizedPnl: number | null;
  withdrawableBalance: number;
  marketPricingAvailable: boolean;
}

export interface SavingsDashboardDTO {
  month: number;
  year: number;
  currency: CurrencyCode;
  monthlyIncome: number;
  monthlyBudget: number;
  totalExpenses: number;
  unspentBudget: number;
  totalAllocated: number;
  remainingUnallocated: number;
  allocationPlan: SavingsAllocationPlanDTO;
  summary: {
    totalAmountSaved: number;
    totalGoldGrams: number;
    totalSilverGrams: number;
    stockPortfolioValue: number | null;
    monthlySavings: number;
    totalInvestedAmount: number;
    totalCurrentMarketValue: number | null;
    totalRealizedPnl: number;
    totalUnrealizedPnl: number | null;
    totalWithdrawableBalance: number;
  };
  categoryHoldings: SavingsHoldingSummaryDTO[];
  providers: SavingsProviderStatusDTO[];
  recentTransactions: SavingsTransactionDTO[];
  growthTimeline: Array<{
    label: string;
    invested: number;
    marketValue: number | null;
  }>;
}

export interface PreciousMetalRateDTO {
  id: string;
  metalType: MetalType;
  purity: MetalPurity;
  price: number;
  currency: 'INR';
  unit: MetalRateUnit;
  source: MetalRateSource;
  rateType: MetalRateType;
  publishedAt: string;
  fetchedAt: string;
  createdAt: string;
}

export interface ProviderFeedHealthDTO {
  source: 'IBJA' | 'AUGMONT';
  displayName: string;
  configured: boolean;
  status: 'ACTIVE' | 'ONBOARDING_REQUIRED' | 'DEGRADED';
  lastFetchAttemptAt?: string;
  lastSuccessfulFetchAt?: string;
  lastError?: string;
  isStale: boolean;
  scheduleDescription: string;
  documentationUrl: string;
  requiredEnvVars: string[];
}

export interface LatestMetalRatesPayloadDTO {
  currency: 'INR';
  timezone: 'Asia/Kolkata';
  goldPerGram: Partial<Record<'999' | '916' | '750' | '585', PreciousMetalRateDTO>>;
  silver999PerGram: PreciousMetalRateDTO | null;
  silver999PerKg: PreciousMetalRateDTO | null;
  comparison: {
    gold24k: {
      benchmark: PreciousMetalRateDTO | null;
      providerBuy: PreciousMetalRateDTO | null;
      providerSell: PreciousMetalRateDTO | null;
      gstPercent: number | null;
      spreadInr: number | null;
    };
    silver999PerGram: {
      benchmark: PreciousMetalRateDTO | null;
      providerBuy: PreciousMetalRateDTO | null;
      providerSell: PreciousMetalRateDTO | null;
      gstPercent: number | null;
      spreadInr: number | null;
    };
  };
  feeds: {
    ibja: ProviderFeedHealthDTO;
    augmont: ProviderFeedHealthDTO;
  };
  cache: {
    cachedAt: string;
    ttlSeconds: number;
    isStale: boolean;
    staleReason?: string;
  };
}

export interface MetalPriceAnalysisDTO {
  metalType: MetalType;
  purity: MetalPurity;
  unit: MetalRateUnit;
  period: MetalAnalysisPeriod;
  timezone: 'Asia/Kolkata';
  dataAvailable: boolean;
  currentPrice: number | null;
  previousPrice: number | null;
  absoluteChange: number | null;
  percentChange: number | null;
  direction: 'UP' | 'DOWN' | 'FLAT' | 'UNAVAILABLE';
  highPrice: number | null;
  lowPrice: number | null;
  averagePrice: number | null;
  source: MetalRateSource | null;
  rateType: MetalRateType | null;
  latestPublishedAt: string | null;
  previousPublishedAt: string | null;
  history: PreciousMetalRateDTO[];
}

export interface MetalPurchaseCalculatorResultDTO {
  amountInr: number;
  metalType: MetalType;
  purity: MetalPurity;
  rateSource: MetalRateSource | null;
  rateType: MetalRateType | null;
  applicablePricePerGram: number | null;
  estimatedQuantityGrams: number | null;
  gstPercent: number;
  gstAmountInr: number;
  additionalChargesInr: number;
  netMetalInvestmentInr: number;
  estimatedTotalPayableInr: number;
  isEstimate: true;
  dataAvailable: boolean;
  quoteTimestamp: string | null;
  disclaimer: string;
}
