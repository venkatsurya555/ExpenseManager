import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  PLATFORM_CATEGORY_SHARE,
  PLATFORM_DAILY_TRANSACTIONS,
  PLATFORM_MONTHLY_VOLUME,
} from '../data/adminDemoData';
import { adminApi, type AdminAnalyticsPayload } from '../services/adminApi';

const PIE_COLORS = [
  '#2563EB',
  '#6366F1',
  '#8B5CF6',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#64748B',
];

export function PlatformAnalyticsPage() {
  const { isDemoMode } = useAdminAuth();
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [liveData, setLiveData] = useState<AdminAnalyticsPayload | null>(null);

  useEffect(() => {
    if (isDemoMode) return;
    adminApi
      .getAnalytics(currency)
      .then(setLiveData)
      .catch(() => setLiveData(null));
  }, [currency, isDemoMode]);

  const symbol = currency === 'INR' ? '₹' : '$';

  const monthlySeries = isDemoMode
    ? PLATFORM_MONTHLY_VOLUME[currency]
    : (liveData?.monthlyTrends ?? []);

  const categoryShare = isDemoMode
    ? PLATFORM_CATEGORY_SHARE
    : (liveData?.categoryDistribution.map((c, idx) => ({
        name: c.name,
        percentage: c.totalAmount,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      })) ?? []);

  const totalVolume = isDemoMode
    ? (PLATFORM_MONTHLY_VOLUME[currency].at(-1)?.volume ?? 0)
    : (liveData?.volumeByCurrency.find((v) => v.currency === currency)
        ?.totalAmount ?? 0);

  const totalTransactions = isDemoMode
    ? (PLATFORM_MONTHLY_VOLUME[currency].at(-1)?.transactions ?? 0)
    : (liveData?.totalTransactions ?? 0);

  const topCategoryName = isDemoMode
    ? `${PLATFORM_CATEGORY_SHARE[0].name} (${PLATFORM_CATEGORY_SHARE[0].percentage}%)`
    : (liveData?.categoryDistribution[0]?.name ?? 'No data yet');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Platform Expense Analytics
          </h1>
          <p className="text-sm text-slate-500">
            Aggregated spending volume, category distribution, and platform
            activity trends.
          </p>
        </div>

        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value as 'INR' | 'USD')}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800"
        >
          <option value="INR">Currency Cohort: INR (₹)</option>
          <option value="USD">Currency Cohort: USD ($)</option>
        </select>
      </div>

      <div className="rounded-2xl bg-slate-900 text-slate-200 p-4 flex items-center gap-3 text-xs">
        <Lock className="h-4 w-4 text-blue-400 shrink-0" />
        <span>
          <strong>Privacy-Preserving Aggregation:</strong> All metrics below are
          computed from anonymized platform totals grouped by currency. Individual
          user transactions are never accessible here.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium uppercase text-slate-500">
            Expense Volume ({currency})
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {symbol}
            {totalVolume.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium uppercase text-slate-500">
            Tracked Transactions
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {totalTransactions.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium uppercase text-slate-500">
            Top Platform Category
          </p>
          <p className="mt-2 text-2xl font-bold text-blue-600">
            {topCategoryName}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Monthly Spending Volume Trend ({currency})
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Aggregated across all active users in this currency cohort
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip
                  formatter={(v: number) => `${symbol}${v.toLocaleString()}`}
                />
                <Line
                  type="monotone"
                  dataKey="volume"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Category-wise Distribution
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            {isDemoMode ? 'Percentage share' : `Total volume (${currency})`}
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryShare}
                  dataKey="percentage"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={80}
                >
                  {categoryShare.map((c) => (
                    <Cell key={c.name} fill={c.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) =>
                    isDemoMode ? `${v}%` : `${symbol}${v.toLocaleString()}`
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Daily Transaction Counts (Platform Activity)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Weekly engagement cadence across all users
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={PLATFORM_DAILY_TRANSACTIONS}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="transactions" fill="#0F172A" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
