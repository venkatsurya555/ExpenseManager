import {
  DEFAULT_EXPENSE_CATEGORIES,
  type BudgetDTO,
  type CategoryDTO,
  type ExpenseDTO,
  type FeedbackDTO,
  type LatestMetalRatesPayloadDTO,
  type MetalAnalysisPeriod,
  type MetalPriceAnalysisDTO,
  type MetalPurchaseCalculatorResultDTO,
  type MetalPurity,
  type MetalType,
  type PreciousMetalRateDTO,
  type SavingsTransactionDTO,
  type UserProfile,
} from '@expensemanager/shared';

export interface NotificationItem {
  id: string;
  type:
    | 'BUDGET_80'
    | 'BUDGET_100'
    | 'BUDGET_EXCEEDED'
    | 'MONTHLY_REMINDER'
    | 'ANNOUNCEMENT';
  title: string;
  message: string;
  dedupeKey?: string;
  isRead: boolean;
  createdAt: string;
}

/**
 * Phase 3 UI Prototype Demo Data.
 * Clearly isolated from production logic; replaced by real API calls in Phase 8.
 */
export const DEMO_USER: UserProfile = {
  id: 'demo-user-1',
  firebaseUid: 'demo-firebase-uid-1',
  name: 'Aarav Sharma',
  email: 'aarav.demo@expensemanager.app',
  role: 'USER',
  status: 'ACTIVE',
  preferredCurrency: 'INR',
  monthlyReminderEnabled: true,
  onboardingCompleted: false,
  createdAt: '2026-08-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
};

export const DEMO_CATEGORIES: CategoryDTO[] = DEFAULT_EXPENSE_CATEGORIES.map((cat, idx) => ({
  id: `cat-${cat.slug}`,
  name: cat.name,
  slug: cat.slug,
  icon: cat.icon,
  color: cat.color,
  isDefault: true,
  isActive: true,
  userId: null,
  ...(idx >= 0 ? {} : {}),
}));

const now = new Date();
const currentYear = now.getFullYear();
const currentMonth = now.getMonth() + 1;

const pad = (n: number) => String(n).padStart(2, '0');
const makeDate = (year: number, month: number, day: number) =>
  `${year}-${pad(month)}-${pad(Math.min(day, 28))}T12:00:00.000Z`;

const prevMonthDate = new Date(currentYear, now.getMonth() - 1, 1);
const prevYear = prevMonthDate.getFullYear();
const prevMonth = prevMonthDate.getMonth() + 1;

const twoMonthsAgoDate = new Date(currentYear, now.getMonth() - 2, 1);
const twoMonthsYear = twoMonthsAgoDate.getFullYear();
const twoMonths = twoMonthsAgoDate.getMonth() + 1;

export const DEMO_BUDGETS: BudgetDTO[] = [
  {
    id: `budget-${currentYear}-${currentMonth}`,
    userId: DEMO_USER.id,
    month: currentMonth,
    year: currentYear,
    currency: 'INR',
    totalLimit: 25000,
    categoryLimits: [
      { categoryId: 'cat-food', limit: 7000 },
      { categoryId: 'cat-travel', limit: 3500 },
      { categoryId: 'cat-shopping', limit: 4500 },
      { categoryId: 'cat-bills-and-utilities', limit: 4500 },
      { categoryId: 'cat-entertainment', limit: 2500 },
    ],
    alertsSent: ['80_PERCENT'],
    createdAt: makeDate(currentYear, currentMonth, 1),
    updatedAt: makeDate(currentYear, currentMonth, 1),
  },
  {
    id: `budget-${prevYear}-${prevMonth}`,
    userId: DEMO_USER.id,
    month: prevMonth,
    year: prevYear,
    currency: 'INR',
    totalLimit: 24000,
    categoryLimits: [
      { categoryId: 'cat-food', limit: 6500 },
      { categoryId: 'cat-travel', limit: 3500 },
    ],
    alertsSent: ['80_PERCENT'],
    createdAt: makeDate(prevYear, prevMonth, 1),
    updatedAt: makeDate(prevYear, prevMonth, 28),
  },
  {
    id: `budget-${twoMonthsYear}-${twoMonths}`,
    userId: DEMO_USER.id,
    month: twoMonths,
    year: twoMonthsYear,
    currency: 'INR',
    totalLimit: 22000,
    categoryLimits: [],
    alertsSent: ['80_PERCENT', '100_PERCENT', 'EXCEEDED'],
    createdAt: makeDate(twoMonthsYear, twoMonths, 1),
    updatedAt: makeDate(twoMonthsYear, twoMonths, 28),
  },
];

export const DEMO_EXPENSES: ExpenseDTO[] = [
  {
    id: 'exp-1',
    userId: DEMO_USER.id,
    categoryId: 'cat-bills-and-utilities',
    categoryName: 'Bills and Utilities',
    categoryColor: '#0F1412',
    amount: 3450,
    currency: 'INR',
    description: 'Hostel Wi-Fi & Electricity Share',
    transactionDate: makeDate(currentYear, currentMonth, 2),
    paymentMethod: 'UPI',
    notes: 'Monthly split with roommate',
    createdAt: makeDate(currentYear, currentMonth, 2),
    updatedAt: makeDate(currentYear, currentMonth, 2),
  },
  {
    id: 'exp-2',
    userId: DEMO_USER.id,
    categoryId: 'cat-food',
    categoryName: 'Food',
    categoryColor: '#14452F',
    amount: 2150,
    currency: 'INR',
    description: 'Weekly Groceries & Tiffin',
    transactionDate: makeDate(currentYear, currentMonth, 5),
    paymentMethod: 'UPI',
    createdAt: makeDate(currentYear, currentMonth, 5),
    updatedAt: makeDate(currentYear, currentMonth, 5),
  },
  {
    id: 'exp-3',
    userId: DEMO_USER.id,
    categoryId: 'cat-education',
    categoryName: 'Education',
    categoryColor: '#58A55C',
    amount: 2800,
    currency: 'INR',
    description: 'System Design Course & Books',
    transactionDate: makeDate(currentYear, currentMonth, 8),
    paymentMethod: 'CARD',
    createdAt: makeDate(currentYear, currentMonth, 8),
    updatedAt: makeDate(currentYear, currentMonth, 8),
  },
  {
    id: 'exp-4',
    userId: DEMO_USER.id,
    categoryId: 'cat-travel',
    categoryName: 'Travel',
    categoryColor: '#2E7D5B',
    amount: 1650,
    currency: 'INR',
    description: 'Metro Card Recharge & Auto Rides',
    transactionDate: makeDate(currentYear, currentMonth, 11),
    paymentMethod: 'UPI',
    createdAt: makeDate(currentYear, currentMonth, 11),
    updatedAt: makeDate(currentYear, currentMonth, 11),
  },
  {
    id: 'exp-5',
    userId: DEMO_USER.id,
    categoryId: 'cat-shopping',
    categoryName: 'Shopping',
    categoryColor: '#E94F37',
    amount: 4200,
    currency: 'INR',
    description: 'Winter Jacket & Desk Lamp',
    transactionDate: makeDate(currentYear, currentMonth, 14),
    paymentMethod: 'CARD',
    createdAt: makeDate(currentYear, currentMonth, 14),
    updatedAt: makeDate(currentYear, currentMonth, 14),
  },
  {
    id: 'exp-6',
    userId: DEMO_USER.id,
    categoryId: 'cat-food',
    categoryName: 'Food',
    categoryColor: '#14452F',
    amount: 2950,
    currency: 'INR',
    description: 'Cafeteria & Weekend Dinner',
    transactionDate: makeDate(currentYear, currentMonth, 17),
    paymentMethod: 'UPI',
    createdAt: makeDate(currentYear, currentMonth, 17),
    updatedAt: makeDate(currentYear, currentMonth, 17),
  },
  {
    id: 'exp-7',
    userId: DEMO_USER.id,
    categoryId: 'cat-healthcare',
    categoryName: 'Healthcare',
    categoryColor: '#D94336',
    amount: 1180,
    currency: 'INR',
    description: 'Pharmacy & Vitamins',
    transactionDate: makeDate(currentYear, currentMonth, 20),
    paymentMethod: 'CASH',
    createdAt: makeDate(currentYear, currentMonth, 20),
    updatedAt: makeDate(currentYear, currentMonth, 20),
  },
  {
    id: 'exp-8',
    userId: DEMO_USER.id,
    categoryId: 'cat-entertainment',
    categoryName: 'Entertainment',
    categoryColor: '#F08C4B',
    amount: 1920,
    currency: 'INR',
    description: 'Movie Tickets & Music Subscription',
    transactionDate: makeDate(currentYear, currentMonth, 23),
    paymentMethod: 'CARD',
    createdAt: makeDate(currentYear, currentMonth, 23),
    updatedAt: makeDate(currentYear, currentMonth, 23),
  },
  // Previous month expenses for comparison & trends
  {
    id: 'exp-prev-1',
    userId: DEMO_USER.id,
    categoryId: 'cat-food',
    categoryName: 'Food',
    categoryColor: '#14452F',
    amount: 6200,
    currency: 'INR',
    description: 'Monthly Groceries & Dining',
    transactionDate: makeDate(prevYear, prevMonth, 10),
    paymentMethod: 'UPI',
    createdAt: makeDate(prevYear, prevMonth, 10),
    updatedAt: makeDate(prevYear, prevMonth, 10),
  },
  {
    id: 'exp-prev-2',
    userId: DEMO_USER.id,
    categoryId: 'cat-bills-and-utilities',
    categoryName: 'Bills and Utilities',
    categoryColor: '#0F1412',
    amount: 4100,
    currency: 'INR',
    description: 'Mobile, Internet & Power Bill',
    transactionDate: makeDate(prevYear, prevMonth, 15),
    paymentMethod: 'BANK_TRANSFER',
    createdAt: makeDate(prevYear, prevMonth, 15),
    updatedAt: makeDate(prevYear, prevMonth, 15),
  },
  {
    id: 'exp-prev-3',
    userId: DEMO_USER.id,
    categoryId: 'cat-travel',
    categoryName: 'Travel',
    categoryColor: '#2E7D5B',
    amount: 3200,
    currency: 'INR',
    description: 'Intercity Train & Commute',
    transactionDate: makeDate(prevYear, prevMonth, 20),
    paymentMethod: 'CARD',
    createdAt: makeDate(prevYear, prevMonth, 20),
    updatedAt: makeDate(prevYear, prevMonth, 20),
  },
  {
    id: 'exp-prev-4',
    userId: DEMO_USER.id,
    categoryId: 'cat-shopping',
    categoryName: 'Shopping',
    categoryColor: '#E94F37',
    amount: 5400,
    currency: 'INR',
    description: 'Shoes & Backpack',
    transactionDate: makeDate(prevYear, prevMonth, 24),
    paymentMethod: 'CARD',
    createdAt: makeDate(prevYear, prevMonth, 24),
    updatedAt: makeDate(prevYear, prevMonth, 24),
  },
  // Two months ago expenses
  {
    id: 'exp-old-1',
    userId: DEMO_USER.id,
    categoryId: 'cat-food',
    categoryName: 'Food',
    categoryColor: '#14452F',
    amount: 7500,
    currency: 'INR',
    description: 'Mess & Dining Out',
    transactionDate: makeDate(twoMonthsYear, twoMonths, 12),
    paymentMethod: 'UPI',
    createdAt: makeDate(twoMonthsYear, twoMonths, 12),
    updatedAt: makeDate(twoMonthsYear, twoMonths, 12),
  },
  {
    id: 'exp-old-2',
    userId: DEMO_USER.id,
    categoryId: 'cat-shopping',
    categoryName: 'Shopping',
    categoryColor: '#E94F37',
    amount: 15800,
    currency: 'INR',
    description: 'Laptop Accessories & Wardrobe',
    transactionDate: makeDate(twoMonthsYear, twoMonths, 18),
    paymentMethod: 'CARD',
    createdAt: makeDate(twoMonthsYear, twoMonths, 18),
    updatedAt: makeDate(twoMonthsYear, twoMonths, 18),
  },
];

export const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    type: 'BUDGET_80',
    title: '80% Monthly Budget Reached',
    message:
      'You have used 81.2% of your monthly budget. Review discretionary spending to stay on track.',
    dedupeKey: `budget-${currentYear}-${currentMonth}-80_PERCENT`,
    isRead: false,
    createdAt: makeDate(currentYear, currentMonth, 23),
  },
  {
    id: 'notif-2',
    type: 'MONTHLY_REMINDER',
    title: 'Monthly Budget Check-In',
    message: 'Remember to review category limits before the next month begins.',
    isRead: true,
    createdAt: makeDate(currentYear, currentMonth, 1),
  },
  {
    id: 'notif-3',
    type: 'ANNOUNCEMENT',
    title: 'Welcome to ExpenseManager',
    message:
      'Track daily expenses, set category limits, and download monthly CSV reports anytime.',
    isRead: true,
    createdAt: makeDate(prevYear, prevMonth, 15),
  },
];

export const DEMO_FEEDBACK: FeedbackDTO[] = [
  {
    id: 'fb-1',
    userId: DEMO_USER.id,
    type: 'FEEDBACK',
    subject: 'Love the category progress bars',
    message: 'Having separate category limits helps me control weekend food orders.',
    status: 'RESOLVED',
    adminNote: 'Thank you for the feedback!',
    createdAt: makeDate(prevYear, prevMonth, 18),
    updatedAt: makeDate(prevYear, prevMonth, 19),
  },
];

// Illustrative Demo-Preview-Only Savings Sandbox Dataset
// Strictly isolated from live provider integrations.
export const DEMO_SANDBOX_QUOTES = {
  JAR_GOLD_INR_PER_GRAM: 12629.9,
  AUGMONT_GOLD_INR_PER_GRAM: 12665.0,
  AUGMONT_SILVER_INR_PER_GRAM: 154.3,
  NIFTY50_ETF_UNIT_PRICE: 268.4,
};

export const DEMO_METAL_PRICE_TRENDS = [
  { day: 'Day 1', gold: 12280, silver: 147.8, stockIndex: 256.4 },
  { day: 'Day 5', gold: 12365, silver: 149.2, stockIndex: 259.1 },
  { day: 'Day 10', gold: 12440, silver: 150.6, stockIndex: 261.8 },
  { day: 'Day 15', gold: 12510, silver: 151.9, stockIndex: 260.2 },
  { day: 'Day 20', gold: 12531.6, silver: 153.28, stockIndex: 265.6 },
  { day: 'Today', gold: 12629.9, silver: 154.3, stockIndex: 268.4 },
];

export const DEMO_STOCK_HOLDINGS = [
  { symbol: 'NIFTYBEES', name: 'Nippon India Nifty 50 ETF', units: 12, avgPrice: 252.0, ltp: 268.4 },
  { symbol: 'GOLDBEES', name: 'Nippon India Gold ETF', units: 25, avgPrice: 61.5, ltp: 64.2 },
  { symbol: 'LIQUIDBEES', name: 'Liquid ETF Treasury', units: 3, avgPrice: 1000.0, ltp: 1000.0 },
];

export const DEMO_SAVINGS_TRANSACTIONS: SavingsTransactionDTO[] = [
  {
    id: 'sav-tx-1',
    userId: DEMO_USER.id,
    provider: 'JAR',
    category: 'JAR_GOLD',
    type: 'BUY',
    amount: 1500,
    currency: 'INR',
    assetQuantity: 0.2004,
    unitLabel: 'GRAMS',
    pricePerUnit: 7485,
    idempotencyKey: 'demo-idem-jar-001',
    status: 'SUCCESSFUL',
    providerReferenceId: 'JAR-DEMO-89012',
    consentConfirmedAt: makeDate(prevYear, prevMonth, 12),
    riskAcknowledgedAt: makeDate(prevYear, prevMonth, 12),
    executionChannel: 'DEMO_SIMULATION',
    statusReason: 'Demo paper simulation confirmed',
    createdAt: makeDate(prevYear, prevMonth, 12),
    updatedAt: makeDate(prevYear, prevMonth, 12),
  },
  {
    id: 'sav-tx-2',
    userId: DEMO_USER.id,
    provider: 'AUGMONT_GOLD',
    category: 'GOLD',
    type: 'BUY',
    amount: 2000,
    currency: 'INR',
    assetQuantity: 0.2663,
    unitLabel: 'GRAMS',
    pricePerUnit: 7510,
    idempotencyKey: 'demo-idem-gold-002',
    status: 'SUCCESSFUL',
    providerReferenceId: 'AUG-GLD-DEMO-4421',
    consentConfirmedAt: makeDate(prevYear, prevMonth, 19),
    riskAcknowledgedAt: makeDate(prevYear, prevMonth, 19),
    executionChannel: 'DEMO_SIMULATION',
    statusReason: 'Demo paper simulation confirmed',
    createdAt: makeDate(prevYear, prevMonth, 19),
    updatedAt: makeDate(prevYear, prevMonth, 19),
  },
  {
    id: 'sav-tx-3',
    userId: DEMO_USER.id,
    provider: 'AUGMONT_SILVER',
    category: 'SILVER',
    type: 'BUY',
    amount: 1200,
    currency: 'INR',
    assetQuantity: 12.6984,
    unitLabel: 'GRAMS',
    pricePerUnit: 94.5,
    idempotencyKey: 'demo-idem-silver-003',
    status: 'SUCCESSFUL',
    providerReferenceId: 'AUG-SLV-DEMO-7719',
    consentConfirmedAt: makeDate(currentYear, currentMonth, 4),
    riskAcknowledgedAt: makeDate(currentYear, currentMonth, 4),
    executionChannel: 'DEMO_SIMULATION',
    statusReason: 'Demo paper simulation confirmed',
    createdAt: makeDate(currentYear, currentMonth, 4),
    updatedAt: makeDate(currentYear, currentMonth, 4),
  },
  {
    id: 'sav-tx-4',
    userId: DEMO_USER.id,
    provider: 'ZERODHA',
    category: 'STOCKS',
    type: 'BUY',
    amount: 3220.8,
    currency: 'INR',
    assetQuantity: 12,
    unitLabel: 'UNITS',
    pricePerUnit: 268.4,
    idempotencyKey: 'demo-idem-kite-004',
    status: 'SUCCESSFUL',
    providerReferenceId: 'KITE-DEMO-90531',
    consentConfirmedAt: makeDate(currentYear, currentMonth, 9),
    riskAcknowledgedAt: makeDate(currentYear, currentMonth, 9),
    executionChannel: 'DEMO_SIMULATION',
    statusReason: 'Demo OAuth order paper-verified',
    createdAt: makeDate(currentYear, currentMonth, 9),
    updatedAt: makeDate(currentYear, currentMonth, 9),
  },
  {
    id: 'sav-tx-5',
    userId: DEMO_USER.id,
    provider: 'AUGMONT_GOLD',
    category: 'GOLD',
    type: 'BUY',
    amount: 1000,
    currency: 'INR',
    assetQuantity: 0.1332,
    unitLabel: 'GRAMS',
    pricePerUnit: 7510,
    idempotencyKey: 'demo-idem-gold-005',
    status: 'PROCESSING',
    providerReferenceId: 'AUG-GLD-DEMO-5508',
    consentConfirmedAt: makeDate(currentYear, currentMonth, 22),
    riskAcknowledgedAt: makeDate(currentYear, currentMonth, 22),
    executionChannel: 'DEMO_SIMULATION',
    statusReason: 'Awaiting bullion settlement webhook confirmation',
    createdAt: makeDate(currentYear, currentMonth, 22),
    updatedAt: makeDate(currentYear, currentMonth, 22),
  },
];

// Clearly Labeled Demo Simulation Dataset for Metal Rates UI Preview
// Strictly separated from live IBJA/Augmont authorized data feeds.
function makeDemoRate(
  id: string,
  metalType: MetalType,
  purity: MetalPurity,
  price: number,
  unit: 'GRAM' | 'KG',
  rateType: 'BENCHMARK' | 'BUY' | 'SELL',
  publishedAt: string
): PreciousMetalRateDTO {
  return {
    id,
    metalType,
    purity,
    price,
    currency: 'INR',
    unit,
    source: 'DEMO_SIMULATION',
    rateType,
    publishedAt,
    fetchedAt: publishedAt,
    createdAt: publishedAt,
  };
}

export function buildDemoLatestMetalRates(): LatestMetalRatesPayloadDTO {
  const pubIso = new Date().toISOString();
  const gold999Bench = makeDemoRate('demo-g-999-b', 'GOLD', '999', 12629.9, 'GRAM', 'BENCHMARK', pubIso);
  const gold999Buy = makeDemoRate('demo-g-999-buy', 'GOLD', '999', 12665.0, 'GRAM', 'BUY', pubIso);
  const gold999Sell = makeDemoRate('demo-g-999-sell', 'GOLD', '999', 12310.0, 'GRAM', 'SELL', pubIso);
  const gold916Bench = makeDemoRate('demo-g-916-b', 'GOLD', '916', 11569.0, 'GRAM', 'BENCHMARK', pubIso);
  const gold750Bench = makeDemoRate('demo-g-750-b', 'GOLD', '750', 9472.4, 'GRAM', 'BENCHMARK', pubIso);
  const gold585Bench = makeDemoRate('demo-g-585-b', 'GOLD', '585', 7388.5, 'GRAM', 'BENCHMARK', pubIso);

  const silverBench = makeDemoRate('demo-s-999-b', 'SILVER', '999', 154.3, 'GRAM', 'BENCHMARK', pubIso);
  const silverBuy = makeDemoRate('demo-s-999-buy', 'SILVER', '999', 156.2, 'GRAM', 'BUY', pubIso);
  const silverSell = makeDemoRate('demo-s-999-sell', 'SILVER', '999', 148.9, 'GRAM', 'SELL', pubIso);
  const silverKg = makeDemoRate('demo-s-999-kg', 'SILVER', '999', 154300, 'KG', 'BENCHMARK', pubIso);

  return {
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    goldPerGram: {
      '999': gold999Bench,
      '916': gold916Bench,
      '750': gold750Bench,
      '585': gold585Bench,
    },
    silver999PerGram: silverBench,
    silver999PerKg: silverKg,
    comparison: {
      gold24k: {
        benchmark: gold999Bench,
        providerBuy: gold999Buy,
        providerSell: gold999Sell,
        gstPercent: 3,
        spreadInr: Math.round((gold999Buy.price - gold999Sell.price) * 100) / 100,
      },
      silver999PerGram: {
        benchmark: silverBench,
        providerBuy: silverBuy,
        providerSell: silverSell,
        gstPercent: 3,
        spreadInr: Math.round((silverBuy.price - silverSell.price) * 100) / 100,
      },
    },
    feeds: {
      ibja: {
        source: 'IBJA',
        displayName: 'IBJA Official Benchmark (Demo Preview)',
        configured: false,
        status: 'ONBOARDING_REQUIRED',
        lastFetchAttemptAt: pubIso,
        lastSuccessfulFetchAt: pubIso,
        isStale: false,
        scheduleDescription:
          'Demo Preview Mode active — configure IBJA_API_TOKEN for live AM/PM IBJA feeds',
        documentationUrl: 'https://www.indiagoldratesapi.com/Documentation.aspx',
        requiredEnvVars: ['IBJA_API_TOKEN', 'IBJA_API_BASE_URL'],
      },
      augmont: {
        source: 'AUGMONT',
        displayName: 'Augmont Bullion API (Demo Preview)',
        configured: false,
        status: 'ONBOARDING_REQUIRED',
        lastFetchAttemptAt: pubIso,
        lastSuccessfulFetchAt: pubIso,
        isStale: false,
        scheduleDescription:
          'Demo Preview Mode active — configure Augmont partner credentials for live buy/sell quotes',
        documentationUrl: 'https://business.augmont.com/',
        requiredEnvVars: ['AUGMONT_API_KEY', 'AUGMONT_API_SECRET', 'AUGMONT_BASE_URL'],
      },
    },
    cache: {
      cachedAt: pubIso,
      ttlSeconds: 300,
      isStale: false,
    },
  };
}

export function buildDemoMetalAnalysis(
  metalType: MetalType,
  purity: MetalPurity,
  period: MetalAnalysisPeriod
): MetalPriceAnalysisDTO {
  const baseByMetal: Record<string, number> = {
    'GOLD-999': 12629.9,
    'GOLD-916': 11569.0,
    'GOLD-750': 9472.4,
    'GOLD-585': 7388.5,
    'SILVER-999': 154.3,
  };
  const currentPrice = baseByMetal[`${metalType}-${purity}`] ?? 12629.9;
  const factorsByPeriod: Record<MetalAnalysisPeriod, number[]> = {
    TODAY: [0.996, 0.998, 1.0],
    '7D': [0.978, 0.984, 0.989, 0.993, 0.997, 1.0],
    '30D': [0.952, 0.964, 0.971, 0.968, 0.985, 0.994, 1.0],
    '3M': [0.915, 0.932, 0.948, 0.961, 0.979, 1.0],
    '6M': [0.872, 0.895, 0.921, 0.944, 0.975, 1.0],
    '1Y': [0.818, 0.849, 0.882, 0.918, 0.962, 1.0],
  };
  const offsetsDays: Record<MetalAnalysisPeriod, number> = {
    TODAY: 0.3,
    '7D': 7,
    '30D': 30,
    '3M': 90,
    '6M': 180,
    '1Y': 365,
  };
  const factors = factorsByPeriod[period];
  const totalSpanMs = offsetsDays[period] * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();

  const history: PreciousMetalRateDTO[] = factors.map((f, idx) => {
    const ts = new Date(
      nowMs - totalSpanMs * (1 - idx / Math.max(1, factors.length - 1))
    ).toISOString();
    return makeDemoRate(
      `demo-hist-${metalType}-${purity}-${period}-${idx}`,
      metalType,
      purity,
      Math.round(currentPrice * f * 100) / 100,
      'GRAM',
      'BENCHMARK',
      ts
    );
  });

  const previousPrice = history[0].price;
  const absDiff = Math.round((currentPrice - previousPrice) * 100) / 100;
  const pct = Math.round(((currentPrice - previousPrice) / previousPrice) * 10000) / 100;
  const prices = history.map((h) => h.price);

  return {
    metalType,
    purity,
    unit: 'GRAM',
    period,
    timezone: 'Asia/Kolkata',
    dataAvailable: true,
    currentPrice,
    previousPrice,
    absoluteChange: absDiff,
    percentChange: pct,
    direction: Math.abs(pct) < 0.05 ? 'FLAT' : absDiff > 0 ? 'UP' : 'DOWN',
    highPrice: Math.max(...prices),
    lowPrice: Math.min(...prices),
    averagePrice:
      Math.round((prices.reduce((a, b) => a + b, 0) / prices.length) * 100) / 100,
    source: 'DEMO_SIMULATION',
    rateType: 'BENCHMARK',
    latestPublishedAt: history[history.length - 1].publishedAt,
    previousPublishedAt: history[0].publishedAt,
    history,
  };
}

export function calculateDemoMetalEstimate(
  amountInr: number,
  metalType: MetalType,
  purity: MetalPurity
): MetalPurchaseCalculatorResultDTO {
  const rates = buildDemoLatestMetalRates();
  const rate =
    metalType === 'SILVER'
      ? rates.comparison.silver999PerGram.providerBuy
      : purity === '999'
        ? rates.comparison.gold24k.providerBuy
        : rates.goldPerGram[purity] ?? null;

  const pricePerGram = rate?.price ?? 0;
  const gstPercent = 3;
  const netMetalInvestmentInr =
    Math.round((amountInr / (1 + gstPercent / 100)) * 100) / 100;
  const gstAmountInr =
    Math.round((amountInr - netMetalInvestmentInr) * 100) / 100;
  const qty =
    pricePerGram > 0
      ? Number((netMetalInvestmentInr / pricePerGram).toFixed(4))
      : 0;

  return {
    amountInr,
    metalType,
    purity,
    rateSource: 'DEMO_SIMULATION',
    rateType: rate?.rateType ?? 'BENCHMARK',
    applicablePricePerGram: pricePerGram,
    estimatedQuantityGrams: qty,
    gstPercent,
    gstAmountInr,
    additionalChargesInr: 0,
    netMetalInvestmentInr,
    estimatedTotalPayableInr: amountInr,
    isEstimate: true,
    dataAvailable: pricePerGram > 0,
    quoteTimestamp: rate?.publishedAt ?? null,
    disclaimer:
      'Demo Estimate Only (Illustrative Paper Quote with 3% GST breakdown). Live executable quotes require connected Augmont/IBJA credentials.',
  };
}
