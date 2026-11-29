import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Pencil,
  PiggyBank,
  Plus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { EditMonthlyLimitModal } from '../components/budgets/EditMonthlyLimitModal';
import { AnimatedNumber } from '../components/ds/AnimatedNumber';
import { CategoryIconBadge } from '../components/ds/CategoryIcon';
import {
  EditorialCard,
  PageTransition,
  StaggerContainer,
  StaggerItem,
  brandEase,
} from '../components/ds/MotionPrimitives';
import { OrganicEmptyState } from '../components/ds/OrganicEmptyState';
import { SpendingProgressRing } from '../components/ds/SpendingProgressRing';
import { SplitBudgetBar } from '../components/ds/SplitBudgetBar';
import { ExpenseFormModal } from '../components/ui/ExpenseFormModal';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, fromCents, toCents } from '../utils/currency';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    expenses,
    categories,
    currentBudget,
    standardMonthlyLimit,
    currentMonthSpent,
    remainingBalance,
    utilizationPercent,
    notifications,
    unreadNotificationsCount,
    updateMonthlySpendingLimit,
  } = useFinance();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editLimitOpen, setEditLimitOpen] = useState(false);

  const masterMonthlyLimit =
    currentBudget?.totalLimit ??
    user?.monthlySpendingLimit ??
    standardMonthlyLimit;
  const totalCategoryAllocated = useMemo(
    () =>
      fromCents(
        (currentBudget?.categoryLimits ?? []).reduce(
          (s, c) => s + toCents(c.limit),
          0
        )
      ),
    [currentBudget]
  );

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

  const categoryData = useMemo(() => {
    const map = new Map<
      string,
      { name: string; value: number; color: string; icon: string }
    >();
    for (const exp of currentMonthExpenses) {
      const cat = categories.find((c) => c.id === exp.categoryId);
      const name = cat?.name ?? exp.categoryName ?? 'Others';
      const color = cat?.color ?? exp.categoryColor ?? '#14452F';
      const icon = cat?.icon ?? 'tag';
      const existing = map.get(name);
      if (existing) {
        existing.value += exp.amount;
      } else {
        map.set(name, { name, value: exp.amount, color, icon });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [currentMonthExpenses, categories]);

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

  const topCategory = categoryData[0];
  const dailyPace =
    currentMonthExpenses.length > 0
      ? currentMonthSpent / Math.max(now.getDate(), 1)
      : 0;

  return (
    <PageTransition className="space-y-6">
      {/* Monthly Overview Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
            Monthly Spending Limit •{' '}
            {now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <div className="text-3xl sm:text-4xl font-extrabold font-display text-[#0F1412] tracking-tight tabular-nums">
              <AnimatedNumber
                value={masterMonthlyLimit}
                formatter={(v) => formatCurrency(v, currency)}
              />
            </div>
            <button
              type="button"
              onClick={() => setEditLimitOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#344E41]/25 bg-white px-3.5 py-1.5 text-xs font-bold text-[#344E41] hover:bg-[#344E41] hover:text-white transition shadow-2xs"
            >
              <Pencil className="h-3 w-3" />
              Edit Monthly Limit
            </button>
          </div>
        </div>
        <Link
          to="/budgets"
          className="text-sm font-semibold text-[#14452F] hover:underline inline-flex items-center gap-1.5"
        >
          Manage Budget Categories <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Warning Alert Banner */}
      {budgetWarnings.length > 0 && utilizationPercent >= 80 && (
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, ease: brandEase }}
          className="rounded-3xl border border-[#E94F37]/35 bg-white p-4 flex items-center justify-between gap-4 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-[#E94F37] text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold font-display text-[#0F1412]">
                {utilizationPercent > 100
                  ? 'Monthly budget exceeded'
                  : utilizationPercent >= 100
                    ? '100% of monthly budget reached'
                    : 'Approaching monthly budget limit'}
              </p>
              <p className="text-xs text-[#627369] mt-0.5">
                You have used {utilizationPercent}% of your{' '}
                {formatCurrency(currentBudget?.totalLimit ?? 0, currency)} monthly
                budget.
              </p>
            </div>
          </div>
          <Link
            to="/notifications"
            className="text-xs font-bold text-[#E94F37] hover:underline shrink-0"
          >
            View Alerts
          </Link>
        </motion.div>
      )}

      {/* Reference Image 1 Hero Composition: Split Dot-Matrix Meter + Dark Forest Spend Card + Quick Action Trio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          {/* Split Percentage Dot-Matrix Budget Bar Card */}
          <EditorialCard className="p-6">
            <SplitBudgetBar
              spentPercent={utilizationPercent}
              spentLabel={formatCurrency(currentMonthSpent, currency)}
              remainingLabel={formatCurrency(remainingBalance, currency)}
            />
          </EditorialCard>

          {/* Dark Forest Emerald Hero Card (Today's Pace / Remaining Balance) */}
          <EditorialCard
            variant="forest"
            className="p-6 sm:p-7 relative overflow-hidden"
          >
            <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-white/75">
                  Remaining Balance
                </p>
                <div className="mt-1 text-3xl sm:text-4xl font-extrabold font-display tracking-tight tabular-nums">
                  <AnimatedNumber
                    value={remainingBalance}
                    formatter={(v) => formatCurrency(v, currency)}
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center rounded-full bg-[#7ED957] text-[#0F1412] px-3 py-1 font-extrabold">
                    {formatCurrency(dailyPace, currency)}/day pace
                  </span>
                  <span className="text-white/80">
                    {topCategory
                      ? `Mostly on ${topCategory.name}`
                      : 'No expenses logged yet'}
                  </span>
                  {remainingBalance > 0 && (
                    <Link
                      to="/savings"
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/25 px-3 py-1 font-bold text-[#F5F0E6] hover:bg-white/25 transition-colors"
                    >
                      Save {formatCurrency(remainingBalance, currency)} →
                    </Link>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-black/25 border border-white/15 px-4 py-3 text-right shrink-0">
                <p className="text-[11px] uppercase tracking-wider text-white/65">
                  Transactions
                </p>
                <p className="text-2xl font-extrabold font-display text-[#7ED957] tabular-nums">
                  {currentMonthExpenses.length}
                </p>
              </div>
            </div>
          </EditorialCard>

          {/* Quick Action Trio (Add / Budgets / Alerts) */}
          <div className="grid grid-cols-3 gap-3">
            <motion.button
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="rounded-2xl bg-white border border-[#DCE5DF] p-4 flex flex-col items-center justify-center gap-2 shadow-xs hover:border-[#14452F] transition-colors"
            >
              <div className="h-9 w-9 rounded-full bg-[#0F1412] text-[#7ED957] flex items-center justify-center">
                <Plus className="h-4 w-4" />
              </div>
              <span className="text-xs font-bold text-[#0F1412]">Add</span>
            </motion.button>

            <motion.button
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => navigate('/budgets')}
              className="rounded-2xl bg-white border border-[#DCE5DF] p-4 flex flex-col items-center justify-center gap-2 shadow-xs hover:border-[#14452F] transition-colors"
            >
              <div className="h-9 w-9 rounded-full bg-[#DCECE3] text-[#14452F] flex items-center justify-center">
                <PiggyBank className="h-4 w-4" />
              </div>
              <span className="text-xs font-bold text-[#0F1412]">Budgets</span>
            </motion.button>

            <motion.button
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative rounded-2xl bg-white border border-[#DCE5DF] p-4 flex flex-col items-center justify-center gap-2 shadow-xs hover:border-[#14452F] transition-colors"
            >
              <div className="h-9 w-9 rounded-full bg-[#DCECE3] text-[#14452F] flex items-center justify-center">
                <Bell className="h-4 w-4" />
              </div>
              <span className="text-xs font-bold text-[#0F1412]">Alerts</span>
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-3 right-3 h-4 min-w-4 rounded-full bg-[#E94F37] px-1 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadNotificationsCount}
                </span>
              )}
            </motion.button>
          </div>
        </div>

        {/* Right Column: Animated Ring + Recent Transactions Card */}
        <div className="lg:col-span-5 space-y-5">
          <EditorialCard className="p-6 flex items-center justify-between gap-5">
            <SpendingProgressRing
              percentage={utilizationPercent}
              size={128}
              strokeWidth={11}
              label="Spent"
            />
            <div className="space-y-2 flex-1">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${
                  utilizationPercent >= 100
                    ? 'bg-[#FCE9E5] text-[#E94F37]'
                    : utilizationPercent >= 80
                      ? 'bg-[#FDF3F1] text-[#E94F37]'
                      : 'bg-[#DCECE3] text-[#14452F]'
                }`}
              >
                {utilizationPercent >= 100
                  ? 'Budget Exceeded'
                  : utilizationPercent >= 80
                    ? 'Warning Zone (>=80%)'
                    : 'Healthy Pace'}
              </span>
              <h2 className="text-base font-bold font-display text-[#0F1412]">
                Monthly Discipline
              </h2>
              <p className="text-xs text-[#627369] leading-relaxed">
                Keep daily outflow balanced so unexpected bills never push you
                over 100%.
              </p>
            </div>
          </EditorialCard>

          <EditorialCard className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold font-display text-[#0F1412]">
                Recent Transactions
              </h2>
              <Link
                to="/expenses"
                className="text-xs font-bold text-[#14452F] hover:underline"
              >
                View All
              </Link>
            </div>

            {currentMonthExpenses.length === 0 ? (
              <OrganicEmptyState
                title="No transactions yet"
                description="No transactions yet. Add your first expense to start tracking."
              />
            ) : (
              <div className="divide-y divide-[#EDF2EE]">
                {currentMonthExpenses.slice(0, 4).map((exp) => {
                  const cat = categories.find((c) => c.id === exp.categoryId);
                  return (
                    <motion.div
                      key={exp.id}
                      whileHover={{ x: 4 }}
                      transition={{ duration: 0.15 }}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryIconBadge
                          icon={cat?.icon ?? 'tag'}
                          color={cat?.color ?? exp.categoryColor ?? '#14452F'}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F1412] truncate">
                            {exp.description}
                          </p>
                          <p className="text-xs text-[#627369]">
                            {exp.categoryName} • {exp.paymentMethod}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold font-display tabular-nums text-[#0F1412] shrink-0">
                        -{formatCurrency(exp.amount, currency)}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </EditorialCard>
        </div>
      </div>

      {/* Charts Row: Daily Velocity + Category Breakdown + Monthly Trends */}
      <StaggerContainer className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <StaggerItem className="lg:col-span-5">
          <EditorialCard className="p-6 h-full">
            <h2 className="text-base font-bold font-display text-[#0F1412]">
              Daily Spending Velocity
            </h2>
            <p className="text-xs text-[#627369] mb-4">
              Outflow curve across this month
            </p>
            <div className="h-56">
              {dailyData.length === 0 ? (
                <OrganicEmptyState
                  title="No daily trend yet"
                  description="Add an expense to see your daily spending curve."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyData}>
                    <defs>
                      <linearGradient id="mintVelocity" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#14452F" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#7ED957" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6ECE8" />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 11, fill: '#627369' }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#627369' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DCE5DF',
                        borderRadius: '16px',
                      }}
                      formatter={(value: number) => formatCurrency(value, currency)}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#14452F"
                      strokeWidth={2.5}
                      fill="url(#mintVelocity)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </EditorialCard>
        </StaggerItem>

        <StaggerItem className="lg:col-span-4">
          <EditorialCard className="p-6 h-full">
            <h2 className="text-base font-bold font-display text-[#0F1412]">
              Category Breakdown
            </h2>
            <p className="text-xs text-[#627369] mb-3">
              Total Categories: {categoryData.length}
            </p>
            {categoryData.length === 0 ? (
              <OrganicEmptyState
                title="No categories spent"
                description="Log an expense to see category shares."
              />
            ) : (
              <div>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={42}
                        outerRadius={68}
                        paddingAngle={2}
                      >
                        {categoryData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#DCE5DF',
                          borderRadius: '16px',
                        }}
                        formatter={(value: number) =>
                          formatCurrency(value, currency)
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 mt-1">
                  {categoryData.map((cat) => (
                    <div
                      key={cat.name}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-[#0F1412]">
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
              </div>
            )}
          </EditorialCard>
        </StaggerItem>

        <StaggerItem className="lg:col-span-3">
          <EditorialCard className="p-6 h-full">
            <h2 className="text-base font-bold font-display text-[#0F1412]">
              Monthly Trends
            </h2>
            <p className="text-xs text-[#627369] mb-4">4-month history</p>
            <div className="h-56">
              {expenses.length === 0 ? (
                <OrganicEmptyState
                  title="Your insights will appear here"
                  description="Your insights will appear here once you start tracking expenses."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6ECE8" />
                    <XAxis
                      dataKey="month"
                      interval={0}
                      tick={{ fontSize: 11, fill: '#627369' }}
                    />
                    <YAxis
                      width={38}
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                      }
                      tick={{ fontSize: 11, fill: '#627369' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DCE5DF',
                        borderRadius: '16px',
                      }}
                      formatter={(value: number) => formatCurrency(value, currency)}
                    />
                    <Bar dataKey="spent" fill="#14452F" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </EditorialCard>
        </StaggerItem>
      </StaggerContainer>

      <ExpenseFormModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
      />
      <EditMonthlyLimitModal
        isOpen={editLimitOpen}
        currentLimit={masterMonthlyLimit}
        existingTotalAllocated={totalCategoryAllocated}
        currency={currency}
        onClose={() => setEditLimitOpen(false)}
        onConfirm={updateMonthlySpendingLimit}
      />
    </PageTransition>
  );
}
