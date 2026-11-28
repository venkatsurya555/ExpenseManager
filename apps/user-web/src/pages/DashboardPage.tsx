import {
  AlertTriangle,
  ArrowRight,
  CreditCard,
  PiggyBank,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../components/ui/StatCard';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../utils/currency';

export function DashboardPage() {
  const { user } = useAuth();
  const {
    expenses,
    categories,
    currentBudget,
    currentMonthSpent,
    remainingBalance,
    utilizationPercent,
    notifications,
  } = useFinance();

  const currency = user?.preferredCurrency ?? 'INR';
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const currentMonthExpenses = useMemo(
    () =>
      expenses
        .filter((e) => {
          const d = new Date(e.transactionDate);
          return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        })
        .sort(
          (a, b) =>
            new Date(b.transactionDate).getTime() -
            new Date(a.transactionDate).getTime()
        ),
    [expenses, currentMonth, currentYear]
  );

  // Daily Spending Chart data
  const dailyData = useMemo(() => {
    const map = new Map<string, number>();
    for (const exp of currentMonthExpenses) {
      const dayLabel = new Date(exp.transactionDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      map.set(dayLabel, (map.get(dayLabel) ?? 0) + exp.amount);
    }
    return Array.from(map.entries())
      .map(([day, amount]) => ({ day, amount }))
      .reverse();
  }, [currentMonthExpenses]);

  // Category-wise Expense Chart data
  const categoryData = useMemo(() => {
    const map = new Map<string, { name: string; value: number; color: string }>();
    for (const exp of currentMonthExpenses) {
      const cat = categories.find((c) => c.id === exp.categoryId);
      const name = cat?.name ?? exp.categoryName ?? 'Others';
      const color = cat?.color ?? exp.categoryColor ?? '#64748B';
      const existing = map.get(name);
      if (existing) {
        existing.value += exp.amount;
      } else {
        map.set(name, { name, value: exp.amount, color });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [currentMonthExpenses, categories]);

  // Monthly Spending Trends (last 4 months)
  const monthlyTrendData = useMemo(() => {
    const result: Array<{ month: string; spent: number }> = [];
    for (let i = 3; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      const m = d.getMonth();
      const y = d.getFullYear();
      const spent = expenses
        .filter((e) => {
          const ed = new Date(e.transactionDate);
          return ed.getMonth() === m && ed.getFullYear() === y;
        })
        .reduce((sum, e) => sum + e.amount, 0);
      result.push({
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        spent,
      });
    }
    return result;
  }, [expenses, currentMonth, currentYear]);

  const budgetWarnings = notifications.filter(
    (n) =>
      n.type === 'BUDGET_80' ||
      n.type === 'BUDGET_100' ||
      n.type === 'BUDGET_EXCEEDED'
  );

  const utilizationTone =
    utilizationPercent >= 100
      ? 'danger'
      : utilizationPercent >= 80
        ? 'warning'
        : 'positive';

  const progressColor =
    utilizationPercent >= 100
      ? 'bg-red-600'
      : utilizationPercent >= 80
        ? 'bg-amber-500'
        : 'bg-emerald-600';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Financial Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Overview for{' '}
            {now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <Link
          to="/budgets"
          className="text-sm font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
        >
          Manage Monthly Budget <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Budget Warning Notification Banner */}
      {budgetWarnings.length > 0 && utilizationPercent >= 80 && (
        <div
          className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${
            utilizationPercent >= 100
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">
                {utilizationPercent > 100
                  ? 'Monthly budget exceeded'
                  : utilizationPercent >= 100
                    ? '100% of monthly budget reached'
                    : 'Approaching monthly budget limit'}
              </p>
              <p className="text-xs mt-0.5 opacity-90">
                You have used {utilizationPercent}% of your{' '}
                {formatCurrency(currentBudget?.totalLimit ?? 0, currency)} monthly
                budget.
              </p>
            </div>
          </div>
          <Link
            to="/notifications"
            className="text-xs font-semibold underline shrink-0"
          >
            View Alerts
          </Link>
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Monthly Budget"
          value={formatCurrency(currentBudget?.totalLimit ?? 0, currency)}
          subtitle={currentBudget ? 'Active monthly cap' : 'No budget set yet'}
          icon={PiggyBank}
          tone="brand"
        />
        <StatCard
          title="Total Amount Spent"
          value={formatCurrency(currentMonthSpent, currency)}
          subtitle={`${currentMonthExpenses.length} transactions this month`}
          icon={CreditCard}
          tone="neutral"
        />
        <StatCard
          title="Remaining Balance"
          value={formatCurrency(remainingBalance, currency)}
          subtitle={remainingBalance < 0 ? 'Over budget' : 'Available to spend'}
          icon={Wallet}
          tone={remainingBalance < 0 ? 'danger' : 'positive'}
        />
        <StatCard
          title="Budget Utilization"
          value={`${utilizationPercent}%`}
          subtitle={
            utilizationPercent >= 100
              ? 'Limit exceeded'
              : utilizationPercent >= 80
                ? 'Warning zone (>=80%)'
                : 'Healthy pace'
          }
          icon={TrendingUp}
          tone={utilizationTone}
        />
      </div>

      {/* Budget Progress Bar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between text-sm font-medium mb-2">
          <span className="text-slate-700">Monthly Utilization Progress</span>
          <span className="text-slate-900 font-semibold">
            {formatCurrency(currentMonthSpent, currency)} /{' '}
            {formatCurrency(currentBudget?.totalLimit ?? 0, currency)}
          </span>
        </div>
        <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
            style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
          />
        </div>
      </div>

      {/* Charts Row: Daily Spending & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Daily Spending Chart
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Daily expense outflow during this month
          </p>
          <div className="h-64">
            {dailyData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No expenses recorded this month yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData}>
                  <defs>
                    <linearGradient id="dailySpendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value, currency)}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fill="url(#dailySpendGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Category-wise Expenses
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Share of this month&apos;s spending by category
          </p>
          {categoryData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              Add an expense to view category breakdown.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                    >
                      {categoryData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value, currency)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                {categoryData.map((cat) => (
                  <div
                    key={cat.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(cat.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Monthly Spending Trends & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Monthly Spending Trends
          </h2>
          <p className="text-xs text-slate-500 mb-4">Last 4 months comparison</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value, currency)}
                />
                <Bar dataKey="spent" fill="#0F172A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent Transactions
              </h2>
              <p className="text-xs text-slate-500">Latest expenses logged</p>
            </div>
            <Link
              to="/expenses"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View All
            </Link>
          </div>

          {currentMonthExpenses.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              No transactions logged yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {currentMonthExpenses.slice(0, 5).map((exp) => (
                <div
                  key={exp.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {exp.description}
                    </p>
                    <p className="text-xs text-slate-500">
                      {exp.categoryName} •{' '}
                      {new Date(exp.transactionDate).toLocaleDateString()} •{' '}
                      {exp.paymentMethod}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-slate-900 shrink-0">
                    {formatCurrency(exp.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
