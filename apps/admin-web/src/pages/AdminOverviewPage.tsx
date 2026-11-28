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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Admin Dashboard Overview
        </h1>
        <p className="text-sm text-slate-500">
          Platform-wide user health, registration growth, and aggregated activity.
        </p>
      </div>

      {/* 6 Required KPI Cards */}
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
          value={totalTransactions.toLocaleString()}
          subtitle="Tracked across sampled accounts"
          icon={Receipt}
          tone="neutral"
        />
        <MetricCard
          title="Expenses Tracked (INR)"
          value={`₹${novInrVolume.toLocaleString('en-IN')}`}
          subtitle="Aggregated Nov platform volume"
          icon={IndianRupee}
          tone="positive"
        />
      </div>

      {/* Charts: User Growth & Daily Transaction Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            User Registration Growth
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Total vs. active users over the past 6 months
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={userGrowthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="users"
                  name="Total Users"
                  stroke="#0F172A"
                  fill="#CBD5E1"
                  fillOpacity={0.35}
                />
                <Area
                  type="monotone"
                  dataKey="active"
                  name="Active Users"
                  stroke="#2563EB"
                  fill="#93C5FD"
                  fillOpacity={0.4}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Daily Transaction Statistics
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Platform transaction volume by day of week
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTransactionsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Bar
                  dataKey="transactions"
                  fill="#2563EB"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Registrations & Recent Admin Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Recent Registrations
          </h2>
          <div className="divide-y divide-slate-100">
            {recentRegistrations.map((u) => (
              <div
                key={u.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {u.name}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{u.email}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-slate-400">
                    {new Date(u.registeredAt).toLocaleDateString()}
                  </span>
                  <StatusBadge status={u.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-600" />
            Recent Administrative Activities
          </h2>
          <div className="divide-y divide-slate-100">
            {activityLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-blue-600">
                    {log.action}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(log.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{log.details}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
