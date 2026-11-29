import { motion } from 'framer-motion';
import { BarChart3, Download, Printer, TrendingDown, TrendingUp } from 'lucide-react';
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
import { AnimatedNumber } from '../components/ds/AnimatedNumber';
import { EditorialCard, PageTransition } from '../components/ds/MotionPrimitives';
import { OrganicEmptyState } from '../components/ds/OrganicEmptyState';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, fromCents, toCents } from '../utils/currency';

type TimeGranularity = 'daily' | 'weekly' | 'monthly';

export function AnalyticsPage() {
  const { user } = useAuth();
  const {
    expenses,
    budgets,
    categories,
    currentBudget,
    standardMonthlyLimit,
    currentMonthSpent,
    remainingBalance,
    downloadCsvReport,
  } = useFinance();
  const currency = user?.preferredCurrency ?? 'INR';
  const [granularity, setGranularity] = useState<TimeGranularity>('daily');
  const masterMonthlyLimit =
    currentBudget?.totalLimit ??
    user?.monthlySpendingLimit ??
    standardMonthlyLimit;
  const totalAllocatedBudget = useMemo(
    () =>
      fromCents(
        (currentBudget?.categoryLimits ?? []).reduce(
          (s, c) => s + toCents(c.limit),
          0
        )
      ),
    [currentBudget]
  );
  const unallocatedBudget = fromCents(
    Math.max(0, toCents(masterMonthlyLimit) - toCents(totalAllocatedBudget))
  );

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

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; value: number; color: string }>();
    currentMonthExpenses.forEach((e) => {
      const cat = categories.find((c) => c.id === e.categoryId);
      const name = cat?.name ?? e.categoryName ?? 'Others';
      const color = cat?.color ?? e.categoryColor ?? '#14452F';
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
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
            Financial Intelligence
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
            Insights &amp; Reports
          </h1>
          <p className="text-sm text-[#627369]">
            Compare monthly momentum, analyze categories, and export reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#DCE5DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F1412] hover:bg-[#F4F7F5] transition-colors"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0F1412] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors shadow-xs"
          >
            <Download className="h-4 w-4 text-[#7ED957]" />
            Download Monthly CSV Report
          </motion.button>
        </div>
      </div>

      {/* Synchronized Master Monthly Budget Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <EditorialCard variant="forest" className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/75">
            Monthly Spending Limit
          </p>
          <p className="mt-1 text-lg font-extrabold text-[#F5F0E6] tabular-nums">
            {formatCurrency(masterMonthlyLimit, currency)}
          </p>
        </EditorialCard>
        <EditorialCard className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#627369]">
            Actual Monthly Expenses
          </p>
          <p className="mt-1 text-lg font-extrabold text-[#E94F37] tabular-nums">
            {formatCurrency(currentMonthSpent, currency)}
          </p>
        </EditorialCard>
        <EditorialCard className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#627369]">
            Remaining Monthly Budget
          </p>
          <p
            className={`mt-1 text-lg font-extrabold tabular-nums ${
              remainingBalance < 0 ? 'text-[#E94F37]' : 'text-[#14452F]'
            }`}
          >
            {formatCurrency(remainingBalance, currency)}
          </p>
        </EditorialCard>
        <EditorialCard className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#627369]">
            Unallocated Buffer
          </p>
          <p className="mt-1 text-lg font-extrabold text-[#344E41] tabular-nums">
            {formatCurrency(unallocatedBudget, currency)}
          </p>
        </EditorialCard>
      </div>

      {expenses.length === 0 ? (
        <EditorialCard className="p-8 sm:p-12">
          <div className="max-w-md mx-auto text-center space-y-3">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#344E41]/10 text-[#344E41] flex items-center justify-center">
              <BarChart3 className="h-6 w-6" />
            </div>
            <OrganicEmptyState
              title="No expense insights yet"
              description="Your insights will appear here once you start tracking expenses."
            />
          </div>
        </EditorialCard>
      ) : (
        <>
          {/* Reference Image 1 Dark Forest Monthly Comparison Card + Trend Switcher */}
          <EditorialCard
            variant="forest"
            className="p-6 sm:p-7 relative overflow-hidden"
          >
            <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
            <div className="relative z-10 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#7ED957]">
                    Monthly Comparison
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-8">
                    <div>
                      <span className="block text-xs text-white/70">This Month</span>
                      <span className="text-2xl sm:text-3xl font-extrabold font-display tabular-nums">
                        <AnimatedNumber
                          value={currentTotal}
                          formatter={(v) => formatCurrency(v, currency)}
                        />
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-white/70">Last Month</span>
                      <span className="text-2xl sm:text-3xl font-extrabold font-display tabular-nums text-white/85">
                        <AnimatedNumber
                          value={prevTotal}
                          formatter={(v) => formatCurrency(v, currency)}
                        />
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#7ED957] text-[#0F1412] px-3 py-1 text-xs font-extrabold">
                      {monthDeltaPct > 0 ? (
                        <TrendingUp className="h-3.5 w-3.5" />
                      ) : (
                        <TrendingDown className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {monthDeltaPct > 0 ? '+' : ''}
                        {monthDeltaPct.toFixed(1)}% vs last month
                      </span>
                    </div>
                  </div>
                </div>

                <div className="inline-flex rounded-full bg-black/30 p-1 self-start">
                  {(['daily', 'weekly', 'monthly'] as TimeGranularity[]).map((tab) => {
                    const active = granularity === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setGranularity(tab)}
                        className={`relative rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                          active ? 'text-[#0F1412]' : 'text-white/80 hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="analytics-granularity-pill"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-[#7ED957]"
                          />
                        )}
                        <span className="relative z-10">{tab}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendSeries}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.12)"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.75)' }}
                      axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.75)' }}
                      axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F1412',
                        borderColor: 'rgba(255,255,255,0.15)',
                        borderRadius: '16px',
                        color: '#FFFFFF',
                      }}
                      formatter={(value: number) => formatCurrency(value, currency)}
                    />
                    <Line
                      type="monotone"
                      dataKey="amount"
                      stroke="#FFFFFF"
                      strokeWidth={2.75}
                      dot={{ r: 4, fill: '#7ED957', strokeWidth: 0 }}
                      activeDot={{ r: 6, fill: '#7ED957' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </EditorialCard>

          {/* Budget vs Actual & Category Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <EditorialCard className="lg:col-span-7 p-6">
              <h2 className="text-base font-bold font-display text-[#0F1412]">
                Budget vs. Actual Spending
              </h2>
              <p className="text-xs text-[#627369] mb-4">
                Monthly target compared against actual expenses
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={budgetVsActual}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6ECE8" />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 12, fill: '#627369' }}
                    />
                    <YAxis tick={{ fontSize: 12, fill: '#627369' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DCE5DF',
                        borderRadius: '16px',
                      }}
                      formatter={(value: number) => formatCurrency(value, currency)}
                    />
                    <Legend
                      formatter={(value) => (
                        <span className="text-xs font-semibold text-[#0F1412]">
                          {value}
                        </span>
                      )}
                    />
                    <Bar dataKey="Budget" fill="#9BC4AD" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="Actual" fill="#14452F" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </EditorialCard>

            <EditorialCard className="lg:col-span-5 p-6">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-base font-bold font-display text-[#0F1412]">
                  Category Breakdown
                </h2>
                <span className="text-xs font-semibold text-[#627369]">
                  Total Categories {categoryBreakdown.length}
                </span>
              </div>
              <p className="text-xs text-[#627369] mb-4">Current month share</p>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={74}
                      paddingAngle={2}
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DCE5DF',
                        borderRadius: '16px',
                      }}
                      formatter={(value: number) => formatCurrency(value, currency)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-2">
                {categoryBreakdown.map((cat) => (
                  <div
                    key={cat.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 text-[#0F1412] font-medium">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </span>
                    <span className="font-bold tabular-nums text-[#14452F]">
                      {formatCurrency(cat.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </EditorialCard>
          </div>
        </>
      )}
    </PageTransition>
  );
}
