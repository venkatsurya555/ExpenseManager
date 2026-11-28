import { Download, Lock } from 'lucide-react';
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
import {
  AdminCard,
  AnimatedNumber,
  PageTransition,
} from '../components/ds/MotionPrimitives';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  PLATFORM_CATEGORY_SHARE,
  PLATFORM_DAILY_TRANSACTIONS,
  PLATFORM_MONTHLY_VOLUME,
} from '../data/adminDemoData';
import { adminApi, type AdminAnalyticsPayload } from '../services/adminApi';

const BRAND_PIE_COLORS = [
  '#14452F',
  '#2E7D5B',
  '#E94F37',
  '#58A55C',
  '#F08C4B',
  '#6B7F6E',
  '#D94336',
  '#7ED957',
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
        color: BRAND_PIE_COLORS[idx % BRAND_PIE_COLORS.length],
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

  const handleExportReport = () => {
    const header = ['Month', 'Volume', 'Currency', 'Transactions'];
    const rows = monthlySeries.map((row: any) => [
      row.month,
      row.volume,
      currency,
      row.transactions ?? row.count ?? 0,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `platform-analytics-${currency.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
            Aggregated Intelligence
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
            Platform Expense Analytics
          </h1>
          <p className="text-sm text-[#5A6A62]">
            Aggregated spending volume, category distribution, and exportable
            reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as 'INR' | 'USD')}
            className="h-10 py-2 leading-tight rounded-full border border-[#DCE5DF] bg-white px-4 text-sm font-semibold text-[#0F1412] focus:border-[#14452F] focus:outline-none"
          >
            <option value="INR">Currency Cohort: INR (₹)</option>
            <option value="USD">Currency Cohort: USD ($)</option>
          </select>
          <button
            type="button"
            onClick={handleExportReport}
            className="h-10 inline-flex items-center gap-2 rounded-full bg-[#0F1412] px-5 text-sm font-semibold text-white hover:bg-[#1E2B24] transition-colors"
          >
            <Download className="h-4 w-4 text-[#7ED957]" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Privacy Notice */}
      <AdminCard
        variant="forest"
        className="relative overflow-hidden rounded-2xl p-4 flex items-center gap-3 text-xs"
      >
        <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
        <Lock className="relative z-10 h-4 w-4 text-[#7ED957] shrink-0" />
        <span className="relative z-10 text-[#E5EFE9]">
          <strong className="text-white">Privacy-Preserving Aggregation:</strong>{' '}
          All metrics are computed from anonymized platform totals grouped by
          currency. Individual user transactions are never accessible here.
        </span>
      </AdminCard>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <AdminCard className="p-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6A62]">
            Expense Volume ({currency})
          </p>
          <p className="mt-2 text-2xl font-extrabold font-display text-[#0F1412]">
            <AnimatedNumber
              value={totalVolume}
              formatter={(v) => `${symbol}${Math.round(v).toLocaleString()}`}
            />
          </p>
        </AdminCard>
        <AdminCard className="p-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6A62]">
            Tracked Transactions
          </p>
          <p className="mt-2 text-2xl font-extrabold font-display text-[#0F1412]">
            <AnimatedNumber value={totalTransactions} />
          </p>
        </AdminCard>
        <AdminCard className="p-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6A62]">
            Top Platform Category
          </p>
          <p className="mt-2 text-2xl font-extrabold font-display text-[#14452F]">
            {topCategoryName}
          </p>
        </AdminCard>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AdminCard className="lg:col-span-7 p-6">
          <h2 className="text-base font-bold font-display text-[#0F1412]">
            Monthly Spending Volume Trend ({currency})
          </h2>
          <p className="text-xs text-[#5A6A62] mb-4">
            Aggregated across active users in this currency cohort
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EFEA" />
                <XAxis
                  dataKey="month"
                  interval={0}
                  tick={{ fontSize: 12, fill: '#5A6A62' }}
                />
                <YAxis
                  width={56}
                  tickFormatter={(v: number) =>
                    v >= 1_000_000
                      ? `${symbol}${(v / 1_000_000).toFixed(1)}M`
                      : v >= 1_000
                        ? `${symbol}${Math.round(v / 1_000)}k`
                        : `${symbol}${v}`
                  }
                  tick={{ fontSize: 12, fill: '#5A6A62' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DCE5DF',
                    borderRadius: '16px',
                  }}
                  formatter={(v: number) => `${symbol}${v.toLocaleString()}`}
                />
                <Line
                  type="monotone"
                  dataKey="volume"
                  stroke="#14452F"
                  strokeWidth={2.75}
                  isAnimationActive={false}
                  dot={{ r: 4.5, fill: '#7ED957', stroke: '#14452F', strokeWidth: 1.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>

        <AdminCard className="lg:col-span-5 p-6">
          <h2 className="text-base font-bold font-display text-[#0F1412]">
            Category-wise Distribution
          </h2>
          <p className="text-xs text-[#5A6A62] mb-2">
            {isDemoMode ? 'Percentage share' : `Total volume (${currency})`}
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryShare}
                  dataKey="percentage"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={76}
                  paddingAngle={2}
                >
                  {categoryShare.map((c) => (
                    <Cell key={c.name} fill={c.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DCE5DF',
                    borderRadius: '16px',
                  }}
                  formatter={(v: number) =>
                    isDemoMode ? `${v}%` : `${symbol}${v.toLocaleString()}`
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            {categoryShare.slice(0, 6).map((c) => (
              <div key={c.name} className="flex items-center justify-between gap-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 truncate text-[#0F1412] font-medium">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className="truncate">{c.name}</span>
                </span>
                <span className="tabular-nums font-bold text-[#5A6A62]">
                  {isDemoMode ? `${c.percentage}%` : `${symbol}${c.percentage}`}
                </span>
              </div>
            ))}
          </div>
        </AdminCard>
      </div>

      <AdminCard className="p-6">
        <h2 className="text-base font-bold font-display text-[#0F1412]">
          Daily Transaction Counts (Platform Activity)
        </h2>
        <p className="text-xs text-[#5A6A62] mb-4">
          Weekly engagement cadence across all users
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={PLATFORM_DAILY_TRANSACTIONS}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7EFEA" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#5A6A62' }} />
              <YAxis tick={{ fontSize: 12, fill: '#5A6A62' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#DCE5DF',
                  borderRadius: '16px',
                }}
              />
              <Bar dataKey="transactions" fill="#14452F" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </AdminCard>
    </PageTransition>
  );
}
