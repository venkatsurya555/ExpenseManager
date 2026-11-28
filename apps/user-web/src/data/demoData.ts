import {
  DEFAULT_EXPENSE_CATEGORIES,
  type BudgetDTO,
  type CategoryDTO,
  type ExpenseDTO,
  type FeedbackDTO,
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
