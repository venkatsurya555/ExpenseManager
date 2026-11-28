import {
  Activity,
  IndianRupee,
  Receipt,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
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
import { MetricCard } from '../components/ui/MetricCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useAdminPlatform } from '../context/AdminPlatformContext';
import {
  PLATFORM_DAILY_TRANSACTIONS,
  PLATFORM_MONTHLY_VOLUME,
  PLATFORM_USER_GROWTH,
} from '../data/adminDemoData';

export function AdminOverviewPage() {
  const { isDemoMode } = useAdminAuth();
  const { users, activityLogs, overview } = useAdminPlatform();

  const totalUsers = overview?.users.total ?? users.length;
  const activeUsers =
    overview?.users.active ?? users.filter((u) => u.status === 'ACTIVE').length;
  const suspendedUsers =
    overview?.users.suspended ??
    users.filter((u) => u.status === 'SUSPENDED').length;
  const newRegistrations =
    overview?.users.newThisMonth ??
    users.filter((u) => {
      const d = new Date(u.registeredAt);
      const now = new Date();
      return (
        d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      );
    }).length;
  const totalTransactions =
    overview?.totalTransactions ??
    users.reduce((s, u) => s + u.transactionCount, 0);
  const novInrVolume = isDemoMode
    ? (PLATFORM_MONTHLY_VOLUME.INR.at(-1)?.volume ?? 0)
    : (overview?.volumeByCurrency.find((v) => v.currency === 'INR')
        ?.totalAmount ?? 0);

  const userGrowthData = isDemoMode
    ? PLATFORM_USER_GROWTH
    : (overview?.userGrowth ?? []);

  const dailyTransactionsData = isDemoMode
    ? PLATFORM_DAILY_TRANSACTIONS
    : (overview?.dailyTransactions ?? []);

  const recentRegistrations = [...users]
    .sort(
      (a, b) =>
        new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime()
    )
    .slice(0, 5);

  const engagementRate =
    totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;

  return (
    <PageTransition className="space-y-6">
      {/* Executive Dark Forest Striped Banner */}
      <AdminCard
        variant="forest"
        className="relative overflow-hidden p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#7ED957]">
            Executive Operations Summary
          </span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-white">
            Platform Health &amp; Growth
          </h1>
          <p className="mt-1.5 text-sm text-[#D6E6DD] max-w-xl">
            Monitor user engagement, transaction velocity, and administrative
            governance in real time.
          </p>
        </div>

        <div className="relative z-10 rounded-3xl bg-[#0F1412]/80 border border-[#7ED957]/35 px-6 py-4 shrink-0 backdrop-blur-xs">
          <p className="text-[11px] uppercase tracking-wider text-[#B6CBBF] font-semibold">
            Active Engagement Rate
          </p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <p className="text-3xl font-extrabold font-display text-white">
              <AnimatedNumber
                value={engagementRate}
                formatter={(v) => `${Math.round(v)}%`}
              />
            </p>
            <span className="rounded-full bg-[#7ED957] px-2 py-0.5 text-[10px] font-bold text-[#0F1412]">
              Healthy
            </span>
          </div>
        </div>
      </AdminCard>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <MetricCard
          title="Total Registered Users"
          value={totalUsers}
          subtitle="All accounts in directory"
          icon={Users}
          tone="brand"
        />
        <MetricCard
          title="Active Users"
          value={activeUsers}
          subtitle="Accounts in good standing"
          icon={UserCheck}
          tone="positive"
        />
        <MetricCard
          title="Suspended Users"
          value={suspendedUsers}
          subtitle="Restricted from login"
          icon={UserX}
          tone={suspendedUsers > 0 ? 'danger' : 'neutral'}
        />
        <MetricCard
          title="New Registrations"
          value={newRegistrations}
          subtitle="Joined this month"
          icon={UserPlus}
          tone="brand"
        />
        <MetricCard
          title="Total Transactions"
          value={totalTransactions}
          subtitle="Tracked across accounts"
          icon={Receipt}
          tone="neutral"
        />
        <MetricCard
          title="Expenses Tracked (INR)"
          value={novInrVolume}
          formatter={(v) => `₹${Math.round(v).toLocaleString('en-IN')}`}
          subtitle="Aggregated platform volume"
          icon={IndianRupee}
          tone="positive"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AdminCard className="lg:col-span-7 p-6">
          <h2 className="text-base font-bold font-display text-[#0F1412]">
            User Registration Growth
          </h2>
          <p className="text-xs text-[#5A6A62] mb-4">
            Total vs. active users over the past 6 months
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={userGrowthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EFEA" />
                <XAxis
                  dataKey="month"
                  interval={0}
                  tick={{ fontSize: 12, fill: '#5A6A62' }}
                />
                <YAxis width={40} tick={{ fontSize: 12, fill: '#5A6A62' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DCE5DF',
                    borderRadius: '16px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="users"
                  name="Total Users"
                  stroke="#14452F"
                  strokeWidth={2.5}
                  fill="#14452F"
                  fillOpacity={0.18}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="active"
                  name="Active Users"
                  stroke="#7ED957"
                  strokeWidth={2.5}
                  fill="#7ED957"
                  fillOpacity={0.28}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>

        <AdminCard className="lg:col-span-5 p-6">
          <h2 className="text-base font-bold font-display text-[#0F1412]">
            Daily Transaction Statistics
          </h2>
          <p className="text-xs text-[#5A6A62] mb-4">
            Platform transaction cadence by day of week
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTransactionsData}>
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
                <Bar
                  dataKey="transactions"
                  fill="#14452F"
                  radius={[10, 10, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>
      </div>

      {/* Recent Registrations & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AdminCard className="lg:col-span-6 p-6">
          <h2 className="text-base font-bold font-display text-[#0F1412] mb-4">
            Recent Registrations
          </h2>
          <div className="divide-y divide-[#EDF3EF]">
            {recentRegistrations.map((u) => (
              <div
                key={u.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F1412] truncate">
                    {u.name}
                  </p>
                  <p className="text-xs text-[#5A6A62] truncate">{u.email}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-[#6E7C74]">
                    {new Date(u.registeredAt).toLocaleDateString()}
                  </span>
                  <StatusBadge status={u.status} />
                </div>
              </div>
            ))}
          </div>
        </AdminCard>

        <AdminCard className="lg:col-span-6 p-6">
          <h2 className="text-base font-bold font-display text-[#0F1412] mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#E94F37]" />
            Recent Administrative Activities
          </h2>
          <div className="divide-y divide-[#EDF3EF]">
            {activityLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-[#14452F]">
                    {log.action}
                  </span>
                  <span className="text-xs text-[#6E7C74]">
                    {new Date(log.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-[#5A6A62]">{log.details}</p>
              </div>
            ))}
          </div>
        </AdminCard>
      </div>
    </PageTransition>
  );
}
