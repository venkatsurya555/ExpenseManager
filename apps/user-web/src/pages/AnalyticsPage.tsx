import { Download, Printer, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../utils/currency';

type TimeGranularity = 'daily' | 'weekly' | 'monthly';

export function AnalyticsPage() {
  const { user } = useAuth();
  const { expenses, budgets, categories, downloadCsvReport } = useFinance();
  const currency = user?.preferredCurrency ?? 'INR';
  const [granularity, setGranularity] = useState<TimeGranularity>('daily');

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const prevMonth = prevMonthDate.getMonth();
  const prevYear = prevMonthDate.getFullYear();

  const currentMonthExpenses = useMemo(
    () =>
      expenses.filter((e) => {
        const d = new Date(e.transactionDate);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      }),
    [expenses, currentMonth, currentYear]
  );

  const prevMonthExpenses = useMemo(
    () =>
      expenses.filter((e) => {
        const d = new Date(e.transactionDate);
        return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
      }),
    [expenses, prevMonth, prevYear]
  );

  const currentTotal = currentMonthExpenses.reduce((s, e) => s + e.amount, 0);
  const prevTotal = prevMonthExpenses.reduce((s, e) => s + e.amount, 0);
  const monthDeltaPct =
    prevTotal > 0 ? ((currentTotal - prevTotal) / prevTotal) * 100 : 0;

  // Trend series for daily / weekly / monthly
  const trendSeries = useMemo(() => {
    if (granularity === 'daily') {
      const map = new Map<string, number>();
      [...currentMonthExpenses]
        .sort(
          (a, b) =>
            new Date(a.transactionDate).getTime() -
            new Date(b.transactionDate).getTime()
        )
        .forEach((e) => {
          const key = new Date(e.transactionDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          });
          map.set(key, (map.get(key) ?? 0) + e.amount);
        });
      return Array.from(map.entries()).map(([label, amount]) => ({
        label,
        amount,
      }));
    }

    if (granularity === 'weekly') {
      const weeks = [0, 0, 0, 0];
      currentMonthExpenses.forEach((e) => {
        const day = new Date(e.transactionDate).getDate();
        const weekIdx = Math.min(3, Math.floor((day - 1) / 7));
        weeks[weekIdx] += e.amount;
      });
      return weeks.map((amount, idx) => ({
        label: `Week ${idx + 1}`,
        amount,
      }));
    }

    // monthly (last 4 months)
    const months: Array<{ label: string; amount: number }> = [];
    for (let i = 3; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      const m = d.getMonth();
      const y = d.getFullYear();
      const sum = expenses
        .filter((e) => {
          const ed = new Date(e.transactionDate);
          return ed.getMonth() === m && ed.getFullYear() === y;
        })
        .reduce((acc, e) => acc + e.amount, 0);
      months.push({
        label: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        amount: sum,
      });
    }
    return months;
  }, [granularity, currentMonthExpenses, expenses, currentMonth, currentYear]);

  // Budget vs Actual across months
  const budgetVsActual = useMemo(() => {
    return [...budgets]
      .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month))
      .map((b) => {
        const actual = expenses
          .filter((e) => {
            const d = new Date(e.transactionDate);
            return d.getMonth() + 1 === b.month && d.getFullYear() === b.year;
          })
          .reduce((s, e) => s + e.amount, 0);
        return {
          month: new Date(b.year, b.month - 1, 1).toLocaleDateString('en-US', {
            month: 'short',
          }),
          Budget: b.totalLimit,
          Actual: actual,
        };
      });
  }, [budgets, expenses]);

  // Category distribution
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; value: number; color: string }>();
    currentMonthExpenses.forEach((e) => {
      const cat = categories.find((c) => c.id === e.categoryId);
      const name = cat?.name ?? e.categoryName ?? 'Others';
      const color = cat?.color ?? e.categoryColor ?? '#64748B';
      const cur = map.get(name);
      if (cur) cur.value += e.amount;
      else map.set(name, { name, value: e.amount, color });
    });
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [currentMonthExpenses, categories]);

  const handleDownloadCsv = async () => {
    await downloadCsvReport(currentMonth + 1, currentYear);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Analytics &amp; Reports
          </h1>
          <p className="text-sm text-slate-500">
            Analyze spending patterns, budget vs. actual performance, and export
            monthly reports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 transition-colors"
          >
            <Download className="h-4 w-4" />
            Download Monthly CSV Report
          </button>
        </div>
      </div>

      {/* Previous Month Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium uppercase text-slate-500">
            This Month Total
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(currentTotal, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium uppercase text-slate-500">
            Previous Month Total
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(prevTotal, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium uppercase text-slate-500">
            Month-over-Month Change
          </p>
          <div className="mt-2 flex items-center gap-2">
            {monthDeltaPct > 0 ? (
              <TrendingUp className="h-5 w-5 text-red-600" />
            ) : (
              <TrendingDown className="h-5 w-5 text-emerald-600" />
            )}
            <span
              className={`text-2xl font-bold ${
                monthDeltaPct > 0 ? 'text-red-600' : 'text-emerald-600'
              }`}
            >
              {monthDeltaPct > 0 ? '+' : ''}
              {monthDeltaPct.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Granularity Toggle Trend Chart */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Spending Trend ({granularity})
            </h2>
            <p className="text-xs text-slate-500">
              Switch between daily, weekly, and monthly views
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {(['daily', 'weekly', 'monthly'] as TimeGranularity[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setGranularity(tab)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  granularity === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip
                formatter={(value: number) => formatCurrency(value, currency)}
              />
              <Line
                type="monotone"
                dataKey="amount"
                stroke="#2563EB"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#2563EB' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Budget vs Actual & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Budget vs. Actual Spending
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Monthly target compared against actual expenses
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetVsActual}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value, currency)}
                />
                <Legend />
                <Bar dataKey="Budget" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Actual" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Category Distribution
          </h2>
          <p className="text-xs text-slate-500 mb-4">Current month</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={85}
                  label={({ name }) => name}
                >
                  {categoryBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => formatCurrency(value, currency)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
