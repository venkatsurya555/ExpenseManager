import { budgetInputSchema, type BudgetInput } from '@expensemanager/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, PiggyBank } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AnimatedNumber } from '../components/ds/AnimatedNumber';
import { CategoryIconBadge } from '../components/ds/CategoryIcon';
import { EditorialCard, PageTransition } from '../components/ds/MotionPrimitives';
import { SplitBudgetBar } from '../components/ds/SplitBudgetBar';
import { WalletIllustration } from '../components/ds/WalletIllustration';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, getCurrencySymbol } from '../utils/currency';

export function BudgetsPage() {
  const { user } = useAuth();
  const {
    categories,
    budgets,
    expenses,
    currentBudget,
    standardMonthlyLimit,
    currentMonthSpent,
    remainingBalance,
    utilizationPercent,
    saveBudget,
  } = useFinance();

  const currency = user?.preferredCurrency ?? 'INR';
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [savedNotice, setSavedNotice] = useState(false);

  const activeCategories = categories.filter((c) => c.isActive);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BudgetInput>({
    resolver: zodResolver(budgetInputSchema),
    defaultValues: {
      month: currentMonth,
      year: currentYear,
      totalLimit: currentBudget?.totalLimit ?? standardMonthlyLimit,
      categoryLimits: activeCategories.map((c) => ({
        categoryId: c.id,
        limit:
          currentBudget?.categoryLimits.find((cl) => cl.categoryId === c.id)
            ?.limit ?? 0,
      })),
    },
  });

  useEffect(() => {
    reset({
      month: currentMonth,
      year: currentYear,
      totalLimit: currentBudget?.totalLimit ?? standardMonthlyLimit,
      categoryLimits: activeCategories.map((c) => ({
        categoryId: c.id,
        limit:
          currentBudget?.categoryLimits.find((cl) => cl.categoryId === c.id)
            ?.limit ?? 0,
      })),
    });
  }, [currentBudget, standardMonthlyLimit, currentMonth, currentYear, reset]);

  const onSubmit = async (data: BudgetInput) => {
    const cleaned: BudgetInput = {
      ...data,
      categoryLimits: data.categoryLimits.filter((cl) => cl.limit > 0),
    };
    await saveBudget(cleaned);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const categoryStats = useMemo(() => {
    const spentMap = new Map<string, number>();
    const countMap = new Map<string, number>();
    for (const exp of expenses) {
      const d = new Date(exp.transactionDate);
      if (d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear) {
        spentMap.set(
          exp.categoryId,
          (spentMap.get(exp.categoryId) ?? 0) + exp.amount
        );
        countMap.set(exp.categoryId, (countMap.get(exp.categoryId) ?? 0) + 1);
      }
    }
    return { spentMap, countMap };
  }, [expenses, currentMonth, currentYear]);

  const budgetHistory = useMemo(() => {
    return [...budgets]
      .sort((a, b) => (a.year !== b.year ? b.year - a.year : b.month - a.month))
      .map((b) => {
        const spent = expenses
          .filter((e) => {
            const d = new Date(e.transactionDate);
            return d.getMonth() + 1 === b.month && d.getFullYear() === b.year;
          })
          .reduce((sum, e) => sum + e.amount, 0);
        const pct = b.totalLimit > 0 ? (spent / b.totalLimit) * 100 : 0;
        return { ...b, spent, pct };
      });
  }, [budgets, expenses]);

  return (
    <PageTransition className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
          Spending Limits
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
          Budget Categories
        </h1>
      </div>

      {/* Reference Image 2 Hero Card + Reference Image 1 Split Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <EditorialCard
          variant="mint"
          className="lg:col-span-5 p-6 flex items-center justify-between gap-4"
        >
          <div className="space-y-3">
            <h2 className="text-xl font-extrabold font-display text-[#0F1412] leading-snug">
              Configure Monthly
              <br />
              Budget Caps
            </h2>
            <p className="text-xs text-[#627369]">
              Keep every category inside safe monthly boundaries.
            </p>
            <a
              href="#budget-form"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1412] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14452F] transition-colors"
            >
              <PiggyBank className="h-3.5 w-3.5 text-[#7ED957]" />
              Edit Category Caps
            </a>
          </div>
          <WalletIllustration />
        </EditorialCard>

        <div className="lg:col-span-7 space-y-4">
          <EditorialCard className="p-6">
            <SplitBudgetBar
              spentPercent={utilizationPercent}
              spentLabel={formatCurrency(currentMonthSpent, currency)}
              remainingLabel={formatCurrency(remainingBalance, currency)}
            />
          </EditorialCard>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <EditorialCard variant="forest" className="p-5 relative overflow-hidden">
              <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
              <div className="relative z-10">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                  Monthly Limit
                </p>
                <p className="mt-2 text-xl font-extrabold font-display tabular-nums">
                  <AnimatedNumber
                    value={currentBudget?.totalLimit ?? 0}
                    formatter={(v) => formatCurrency(v, currency)}
                  />
                </p>
              </div>
            </EditorialCard>

            <EditorialCard className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#627369]">
                Available Balance
              </p>
              <p
                className={`mt-2 text-xl font-extrabold font-display tabular-nums ${
                  remainingBalance < 0 ? 'text-[#E94F37]' : 'text-[#14452F]'
                }`}
              >
                <AnimatedNumber
                  value={remainingBalance}
                  formatter={(v) => formatCurrency(v, currency)}
                />
              </p>
            </EditorialCard>

            <EditorialCard className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#627369]">
                Spent This Month
              </p>
              <p className="mt-2 text-xl font-extrabold font-display tabular-nums text-[#0F1412]">
                <AnimatedNumber
                  value={currentMonthSpent}
                  formatter={(v) => formatCurrency(v, currency)}
                />
              </p>
            </EditorialCard>
          </div>
        </div>
      </div>

      {/* Category Limits Form (Image 2 Stacked Cards Feel) */}
      <EditorialCard id="budget-form" className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EDF2EE]">
            <h2 className="text-base font-bold font-display text-[#0F1412]">
              {now.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}{' '}
              Limits
            </h2>
            {savedNotice && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14452F] bg-[#DCECE3] px-3 py-1 rounded-full"
              >
                <CheckCircle2 className="h-4 w-4" />
                Budget saved
              </motion.span>
            )}
          </div>

          <div className="max-w-sm">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
              Total Monthly Spending Limit ({getCurrencySymbol(currency)})
            </label>
            <input
              type="number"
              step="0.01"
              {...register('totalLimit', { valueAsNumber: true })}
              className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-4 py-2.5 text-sm font-bold tabular-nums text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20"
            />
            {errors.totalLimit && (
              <p className="mt-1 text-xs text-[#E94F37]">
                {errors.totalLimit.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeCategories.map((cat, index) => {
              const spent = categoryStats.spentMap.get(cat.id) ?? 0;
              const txCount = categoryStats.countMap.get(cat.id) ?? 0;
              const configuredLimit =
                currentBudget?.categoryLimits.find(
                  (cl) => cl.categoryId === cat.id
                )?.limit ?? 0;
              const catPct =
                configuredLimit > 0 ? (spent / configuredLimit) * 100 : 0;
              const isOver = configuredLimit > 0 && catPct >= 100;

              return (
                <motion.div
                  key={cat.id}
                  whileHover={{ y: -2 }}
                  className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                    isOver
                      ? 'border-[#E94F37]/60 bg-[#FDF3F1]/40'
                      : 'border-[#E3EAE5] bg-[#F4F7F5]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIconBadge
                        icon={cat.icon}
                        color={cat.color}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F1412] truncate">
                          {cat.name}
                        </p>
                        <p className="text-[11px] text-[#627369]">
                          {txCount} {txCount === 1 ? 'transaction' : 'transactions'} so far
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold tabular-nums text-[#14452F] shrink-0">
                      {formatCurrency(spent, currency)}
                    </span>
                  </div>

                  <input
                    type="hidden"
                    value={cat.id}
                    {...register(`categoryLimits.${index}.categoryId`)}
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register(`categoryLimits.${index}.limit`, {
                      valueAsNumber: true,
                    })}
                    className="w-full rounded-xl border border-[#DCE5DF] bg-white px-3 py-2 text-sm tabular-nums text-[#0F1412] focus:border-[#14452F] focus:outline-none"
                    placeholder="0"
                  />

                  {configuredLimit > 0 && (
                    <div>
                      <div className="flex justify-between text-[11px] mb-1.5">
                        <span className="text-[#627369] font-medium">
                          {catPct.toFixed(0)}% used
                        </span>
                        {catPct >= 80 && (
                          <span className="inline-flex items-center gap-1 font-bold text-[#E94F37]">
                            <AlertTriangle className="h-3 w-3" />
                            {catPct >= 100 ? 'Exceeded' : 'Near limit'}
                          </span>
                        )}
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#DCE5DF] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(catPct, 100)}%` }}
                          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                          className={`h-full rounded-full ${
                            catPct >= 100
                              ? 'bg-[#E94F37]'
                              : catPct >= 80
                                ? 'bg-[#F08C4B]'
                                : 'bg-[#14452F]'
                          }`}
                        />
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              className="rounded-full bg-[#0F1412] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors shadow-xs"
            >
              Save Monthly Budget
            </motion.button>
          </div>
        </form>
      </EditorialCard>

      {/* Budget History */}
      <EditorialCard className="p-6">
        <h2 className="text-base font-bold font-display text-[#0F1412] mb-4">
          Monthly Budget Comparison &amp; History
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6ECE8] text-xs uppercase text-[#627369]">
                <th className="py-3 pr-4">Month</th>
                <th className="py-3 pr-4">Budget Limit</th>
                <th className="py-3 pr-4">Total Spent</th>
                <th className="py-3 pr-4">Utilization</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EE]">
              {budgetHistory.map((b) => {
                const label = new Date(b.year, b.month - 1, 1).toLocaleDateString(
                  'en-US',
                  { month: 'long', year: 'numeric' }
                );
                return (
                  <tr key={b.id}>
                    <td className="py-3.5 pr-4 font-semibold text-[#0F1412]">
                      {label}
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums">
                      {formatCurrency(b.totalLimit, b.currency)}
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums">
                      {formatCurrency(b.spent, b.currency)}
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums">
                      {b.pct.toFixed(1)}%
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`inline-flex rounded-full px-3 py-0.5 text-xs font-bold ${
                          b.pct > 100
                            ? 'bg-[#FCE9E5] text-[#E94F37]'
                            : b.pct >= 80
                              ? 'bg-[#FDF3F1] text-[#E94F37]'
                              : 'bg-[#DCECE3] text-[#14452F]'
                        }`}
                      >
                        {b.pct > 100
                          ? 'Exceeded'
                          : b.pct >= 80
                            ? 'Warning'
                            : 'Within Budget'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </EditorialCard>
    </PageTransition>
  );
}
