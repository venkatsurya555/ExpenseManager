import {
  DEFAULT_EXPENSE_CATEGORIES,
  type CategoryDTO,
  type CurrencyCode,
  type FeedbackStatus,
  type FeedbackType,
  type UserProfile,
  type UserStatus,
} from '@expensemanager/shared';

export interface AdminManagedUser {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  preferredCurrency: CurrencyCode;
  transactionCount: number;
  registeredAt: string;
  lastActiveAt: string;
}

export interface PlatformAnnouncement {
  id: string;
  type: 'ANNOUNCEMENT' | 'MAINTENANCE';
  title: string;
  message: string;
  publishedBy: string;
  publishedAt: string;
}

export interface AdminFeedbackItem {
  id: string;
  userName: string;
  userEmail: string;
  type: FeedbackType;
  subject: string;
  message: string;
  status: FeedbackStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogItem {
  id: string;
  adminName: string;
  action: string;
  targetType:
    | 'USER'
    | 'CATEGORY'
    | 'NOTIFICATION'
    | 'FEEDBACK'
    | 'SYSTEM'
    | 'SAVINGS';
  details: string;
  createdAt: string;
}

export const DEMO_ADMIN: UserProfile = {
  id: 'admin-1',
  firebaseUid: 'demo-admin-uid-1',
  name: 'Priya Nair',
  email: 'admin@expensemanager.app',
  role: 'ADMIN',
  status: 'ACTIVE',
  preferredCurrency: 'INR',
  monthlyReminderEnabled: true,
  createdAt: '2026-01-10T09:00:00.000Z',
  updatedAt: '2026-11-01T09:00:00.000Z',
};

export const DEMO_MANAGED_USERS: AdminManagedUser[] = [
  {
    id: 'u-1',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    status: 'ACTIVE',
    preferredCurrency: 'INR',
    transactionCount: 42,
    registeredAt: '2026-08-14T10:30:00.000Z',
    lastActiveAt: '2026-11-28T09:15:00.000Z',
  },
  {
    id: 'u-2',
    name: 'Meera Patel',
    email: 'meera.patel@example.com',
    status: 'ACTIVE',
    preferredCurrency: 'INR',
    transactionCount: 31,
    registeredAt: '2026-09-02T14:20:00.000Z',
    lastActiveAt: '2026-11-27T19:45:00.000Z',
  },
  {
    id: 'u-3',
    name: 'Liam Carter',
    email: 'liam.carter@example.com',
    status: 'ACTIVE',
    preferredCurrency: 'USD',
    transactionCount: 28,
    registeredAt: '2026-10-11T08:00:00.000Z',
    lastActiveAt: '2026-11-26T16:10:00.000Z',
  },
  {
    id: 'u-4',
    name: 'Rohan Verma',
    email: 'rohan.verma@example.com',
    status: 'SUSPENDED',
    preferredCurrency: 'INR',
    transactionCount: 9,
    registeredAt: '2026-10-19T11:45:00.000Z',
    lastActiveAt: '2026-11-10T12:00:00.000Z',
  },
  {
    id: 'u-5',
    name: 'Ananya Iyer',
    email: 'ananya.iyer@example.com',
    status: 'ACTIVE',
    preferredCurrency: 'INR',
    transactionCount: 18,
    registeredAt: '2026-11-18T15:30:00.000Z',
    lastActiveAt: '2026-11-28T08:05:00.000Z',
  },
  {
    id: 'u-6',
    name: 'Daniel Kim',
    email: 'daniel.kim@example.com',
    status: 'DEACTIVATED',
    preferredCurrency: 'USD',
    transactionCount: 5,
    registeredAt: '2026-09-25T17:10:00.000Z',
    lastActiveAt: '2026-10-02T09:00:00.000Z',
  },
  {
    id: 'u-7',
    name: 'Sneha Reddy',
    email: 'sneha.reddy@example.com',
    status: 'ACTIVE',
    preferredCurrency: 'INR',
    transactionCount: 24,
    registeredAt: '2026-11-22T12:00:00.000Z',
    lastActiveAt: '2026-11-27T21:30:00.000Z',
  },
];

export const DEMO_ADMIN_CATEGORIES: CategoryDTO[] = DEFAULT_EXPENSE_CATEGORIES.map(
  (c) => ({
    id: `cat-${c.slug}`,
    name: c.name,
    slug: c.slug,
    icon: c.icon,
    color: c.color,
    isDefault: true,
    isActive: true,
    userId: null,
  })
);

export const DEMO_ANNOUNCEMENTS: PlatformAnnouncement[] = [
  {
    id: 'ann-1',
    type: 'ANNOUNCEMENT',
    title: 'CSV Monthly Report Export Now Available',
    message:
      'Users can now export their monthly expense breakdown directly as CSV from the Analytics page.',
    publishedBy: 'Priya Nair',
    publishedAt: '2026-11-15T10:00:00.000Z',
  },
  {
    id: 'ann-2',
    type: 'MAINTENANCE',
    title: 'Scheduled Database Maintenance Window',
    message:
      'Routine index optimization will run Sunday 02:00–02:30 UTC with minimal downtime.',
    publishedBy: 'Priya Nair',
    publishedAt: '2026-11-24T14:00:00.000Z',
  },
];

export const DEMO_ADMIN_FEEDBACK: AdminFeedbackItem[] = [
  {
    id: 'fb-101',
    userName: 'Aarav Sharma',
    userEmail: 'aarav.sharma@example.com',
    type: 'FEEDBACK',
    subject: 'Category progress bars are super clear',
    message:
      'Seeing 80% budget alerts inside the dashboard stopped me from overspending last week.',
    status: 'RESOLVED',
    adminNote: 'Thank you for sharing! Glad the alerts helped.',
    createdAt: '2026-11-18T11:20:00.000Z',
    updatedAt: '2026-11-19T09:10:00.000Z',
  },
  {
    id: 'fb-102',
    userName: 'Meera Patel',
    userEmail: 'meera.patel@example.com',
    type: 'SUPPORT',
    subject: 'Need guidance on changing preferred currency',
    message:
      'I moved for an internship and want to display future budgets in EUR. Where is the toggle?',
    status: 'OPEN',
    createdAt: '2026-11-26T16:40:00.000Z',
    updatedAt: '2026-11-26T16:40:00.000Z',
  },
  {
    id: 'fb-103',
    userName: 'Liam Carter',
    userEmail: 'liam.carter@example.com',
    type: 'BUG',
    subject: 'Date filter reset behavior on mobile',
    message:
      'Clearing filters works, though keeping the scroll position on mobile would feel smoother.',
    status: 'IN_PROGRESS',
    adminNote: 'Queued for upcoming UI polish release.',
    createdAt: '2026-11-27T08:15:00.000Z',
    updatedAt: '2026-11-27T12:00:00.000Z',
  },
];

export const DEMO_ACTIVITY_LOGS: ActivityLogItem[] = [
  {
    id: 'log-1',
    adminName: 'Priya Nair',
    action: 'USER_SUSPENDED',
    targetType: 'USER',
    details: 'Suspended account rohan.verma@example.com due to policy review.',
    createdAt: '2026-11-10T12:05:00.000Z',
  },
  {
    id: 'log-2',
    adminName: 'Priya Nair',
    action: 'ANNOUNCEMENT_PUBLISHED',
    targetType: 'NOTIFICATION',
    details: 'Published maintenance notice: Scheduled Database Maintenance Window.',
    createdAt: '2026-11-24T14:00:00.000Z',
  },
  {
    id: 'log-3',
    adminName: 'Priya Nair',
    action: 'FEEDBACK_UPDATED',
    targetType: 'FEEDBACK',
    details: 'Marked ticket fb-103 as IN_PROGRESS.',
    createdAt: '2026-11-27T12:00:00.000Z',
  },
];

export const PLATFORM_USER_GROWTH = [
  { month: 'Jun', users: 120, active: 95 },
  { month: 'Jul', users: 195, active: 158 },
  { month: 'Aug', users: 310, active: 254 },
  { month: 'Sep', users: 465, active: 390 },
  { month: 'Oct', users: 640, active: 540 },
  { month: 'Nov', users: 845, active: 722 },
];

export const PLATFORM_DAILY_TRANSACTIONS = [
  { day: 'Mon', transactions: 412 },
  { day: 'Tue', transactions: 389 },
  { day: 'Wed', transactions: 455 },
  { day: 'Thu', transactions: 478 },
  { day: 'Fri', transactions: 590 },
  { day: 'Sat', transactions: 642 },
  { day: 'Sun', transactions: 518 },
];

export const PLATFORM_MONTHLY_VOLUME: Record<
  'INR' | 'USD',
  Array<{ month: string; volume: number; transactions: number }>
> = {
  INR: [
    { month: 'Jul', volume: 1240000, transactions: 4200 },
    { month: 'Aug', volume: 1580000, transactions: 5150 },
    { month: 'Sep', volume: 1920000, transactions: 6410 },
    { month: 'Oct', volume: 2310000, transactions: 7820 },
    { month: 'Nov', volume: 2745000, transactions: 9140 },
  ],
  USD: [
    { month: 'Jul', volume: 32400, transactions: 810 },
    { month: 'Aug', volume: 41200, transactions: 1020 },
    { month: 'Sep', volume: 48900, transactions: 1240 },
    { month: 'Oct', volume: 56100, transactions: 1410 },
    { month: 'Nov', volume: 63800, transactions: 1620 },
  ],
};

export const PLATFORM_CATEGORY_SHARE = [
  { name: 'Food', percentage: 31, color: '#14452F' },
  { name: 'Bills and Utilities', percentage: 21, color: '#6B7F6E' },
  { name: 'Shopping', percentage: 16, color: '#E94F37' },
  { name: 'Travel', percentage: 12, color: '#2E7D5B' },
  { name: 'Education', percentage: 9, color: '#58A55C' },
  { name: 'Entertainment', percentage: 6, color: '#F08C4B' },
  { name: 'Healthcare', percentage: 3, color: '#D94336' },
  { name: 'Others', percentage: 2, color: '#7ED957' },
];
