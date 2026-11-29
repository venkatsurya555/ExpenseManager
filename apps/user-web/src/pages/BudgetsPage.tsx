import {
  budgetInputSchema,
  type BudgetInput,
  type CategoryDTO,
} from '@expensemanager/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Lock,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { CategoryTransactionsModal } from '../components/budgets/CategoryTransactionsModal';
import { EditMonthlyLimitModal } from '../components/budgets/EditMonthlyLimitModal';
import { AnimatedNumber } from '../components/ds/AnimatedNumber';
import { CategoryIconBadge } from '../components/ds/CategoryIcon';
import { EditorialCard, PageTransition } from '../components/ds/MotionPrimitives';
import { SplitBudgetBar } from '../components/ds/SplitBudgetBar';
import { WalletIllustration } from '../components/ds/WalletIllustration';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, fromCents, toCents } from '../utils/currency';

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
    updateMonthlySpendingLimit,
    addCustomCategory,
    removeCategory,
  } = useFinance();

  const currency = user?.preferredCurrency ?? 'INR';
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [savedNotice, setSavedNotice] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryDTO | null>(
    null
  );
  const [editLimitOpen, setEditLimitOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  const activeCategories = categories.filter((c) => c.isActive);
  const masterMonthlyLimit =
    currentBudget?.totalLimit ??
    user?.monthlySpendingLimit ??
    standardMonthlyLimit;

  const existingSavedAllocated = useMemo(
    () =>
      fromCents(
        (currentBudget?.categoryLimits ?? []).reduce(
          (sum, cl) => sum + toCents(cl.limit),
          0
        )
      ),
    [currentBudget]
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<BudgetInput>({
    resolver: zodResolver(budgetInputSchema),
    defaultValues: {
      month: currentMonth,
      year: currentYear,
      totalLimit: masterMonthlyLimit,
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
      totalLimit: masterMonthlyLimit,
      categoryLimits: activeCategories.map((c) => ({
        categoryId: c.id,
        limit:
          currentBudget?.categoryLimits.find((cl) => cl.categoryId === c.id)
            ?.limit ?? 0,
      })),
    });
  }, [
    masterMonthlyLimit,
    currentBudget,
    currentMonth,
    currentYear,
    categories.length,
    reset,
  ]);

  const watchedTotalLimit = Number(watch('totalLimit')) || 0;
  const watchedLimits = watch('categoryLimits') ?? [];
  const totalAllocated = useMemo(
    () =>
      fromCents(
        watchedLimits.reduce(
          (sum, item) => sum + (Number(item?.limit) > 0 ? toCents(Number(item.limit)) : 0),
          0
        )
      ),
    [watchedLimits]
  );
  const unallocatedBalance = fromCents(
    toCents(watchedTotalLimit) - toCents(totalAllocated)
  );
  const allocationExceedsLimit = totalAllocated > watchedTotalLimit;

  const onSubmit = async (data: BudgetInput) => {
    setFormError(null);
    const cleanedLimits = data.categoryLimits
      .map((cl) => ({
        categoryId: cl.categoryId,
        limit: Number.isFinite(cl.limit) && cl.limit > 0 ? cl.limit : 0,
      }))
      .filter((cl) => cl.limit > 0);
    const allocatedSum = fromCents(
      cleanedLimits.reduce((s, cl) => s + toCents(cl.limit), 0)
    );
    if (allocatedSum > data.totalLimit) {
      setFormError(
        'Total category allocations cannot exceed your monthly spending limit.'
      );
      return;
    }
    try {
      await saveBudget({
        ...data,
        totalLimit: masterMonthlyLimit,
        categoryLimits: cleanedLimits,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save monthly budget'
      );
    }
  };

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) {
      setFormError('Enter at least 2 characters for the custom category.');
      return;
    }
    setFormError(null);
    try {
      setAddingCat(true);
      await addCustomCategory({ name: trimmed, color: '#344E41' });
      setNewCategoryName('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to add category'
      );
    } finally {
      setAddingCat(false);
    }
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
              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                    Monthly Limit
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditLimitOpen(true)}
                    className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-[#7ED957] hover:bg-white/25 transition"
                  >
                    <Pencil className="h-2.5 w-2.5" />
                    Edit
                  </button>
                </div>
                <p className="text-xl font-extrabold font-display tabular-nums">
                  <AnimatedNumber
                    value={masterMonthlyLimit}
                    formatter={(v) => formatCurrency(v, currency)}
                  />
                </p>
              </div>
            </EditorialCard>

            <EditorialCard className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#627369]">
                Remaining Monthly Budget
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
                Actual Monthly Expenses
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

          <input
            type="hidden"
            {...register('totalLimit', { valueAsNumber: true })}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="rounded-2xl border border-[#344E41]/20 bg-[#F5F0E6]/65 px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#344E41]/75 flex items-center gap-1.5">
                  <Lock className="h-3 w-3" />
                  Total Monthly Spending Limit
                </p>
                <p className="mt-0.5 text-lg font-extrabold text-[#1D2D24] tabular-nums">
                  {formatCurrency(masterMonthlyLimit, currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditLimitOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#344E41] px-4 py-2 text-xs font-bold text-[#F5F0E6] hover:bg-[#273B31] transition shrink-0"
              >
                <Pencil className="h-3.5 w-3.5 text-[#7ED957]" />
                Edit Monthly Limit
              </button>
            </div>
            {errors.totalLimit && (
              <p className="mt-1 text-xs text-[#E94F37]">
                {errors.totalLimit.message}
              </p>
            )}

            <div className="rounded-2xl bg-[#F5F0E6]/75 border border-[#344E41]/15 px-4 py-3 flex items-center justify-between gap-4 text-xs">
              <div>
                <p className="text-[#344E41]/75 font-semibold">
                  Total Category Allocation
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#1D2D24] tabular-nums">
                  {formatCurrency(totalAllocated, currency)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[#344E41]/75 font-semibold">
                  Unallocated Budget
                </p>
                <p
                  className={`mt-0.5 text-sm font-extrabold tabular-nums ${
                    allocationExceedsLimit ? 'text-[#E94F37]' : 'text-[#344E41]'
                  }`}
                >
                  {formatCurrency(unallocatedBalance, currency)}
                </p>
              </div>
            </div>
          </div>

          {formError && (
            <div className="rounded-2xl border border-[#E94F37]/40 bg-[#FDF3F1] px-4 py-2.5 text-xs font-semibold text-[#C93B25]">
              {formError}
            </div>
          )}

          <p className="text-xs text-[#627369]">
            Click any category card below to inspect its transaction history inside a popup on this page.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeCategories.map((cat, index) => {
              const spent = categoryStats.spentMap.get(cat.id) ?? 0;
              const txCount = categoryStats.countMap.get(cat.id) ?? 0;
              const configuredLimit =
                currentBudget?.categoryLimits.find(
                  (cl) => cl.categoryId === cat.id
                )?.limit ?? 0;
              const catRemaining = configuredLimit - spent;
              const catPct =
                configuredLimit > 0 ? (spent / configuredLimit) * 100 : 0;
              const isOver = configuredLimit > 0 && catPct >= 100;

              return (
                <motion.div
                  key={cat.id}
                  role="button"
                  tabIndex={0}
                  whileHover={{ y: -2 }}
                  onClick={() => setSelectedCategory(cat)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedCategory(cat);
                    }
                  }}
                  className={`rounded-2xl border p-4 space-y-3 transition-all cursor-pointer text-left ${
                    isOver
                      ? 'border-[#E94F37]/60 bg-[#FDF3F1]/40 hover:shadow-md'
                      : 'border-[#E3EAE5] bg-[#F4F7F5]/60 hover:border-[#344E41]/45 hover:bg-white hover:shadow-md'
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
                        <p className="text-sm font-bold text-[#0F1412] truncate flex items-center gap-1">
                          <span>{cat.name}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-[#344E41]/55 shrink-0" />
                        </p>
                        {txCount > 0 && (
                          <p className="text-[11px] font-medium text-[#344E41]">
                            {txCount} {txCount === 1 ? 'transaction' : 'transactions'}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-bold tabular-nums text-[#14452F]">
                        {formatCurrency(spent, currency)}
                      </span>
                      {activeCategories.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove ${cat.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            void removeCategory(cat.id);
                          }}
                          className="p-1 rounded-lg text-[#627369] hover:text-[#E94F37] hover:bg-[#FDF3F1]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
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
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    {...register(`categoryLimits.${index}.limit`, {
                      setValueAs: (v) =>
                        v === '' || Number.isNaN(Number(v)) ? 0 : Number(v),
                    })}
                    className="w-full rounded-xl border border-[#DCE5DF] bg-white px-3 py-2 text-sm tabular-nums text-[#0F1412] focus:border-[#14452F] focus:outline-none"
                    placeholder="0"
                  />

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#627369]">
                      Remaining:{' '}
                      <strong
                        className={
                          catRemaining < 0 ? 'text-[#E94F37]' : 'text-[#14452F]'
                        }
                      >
                        {formatCurrency(catRemaining, currency)}
                      </strong>
                    </span>
                    <span className="font-medium text-[#627369]">
                      {configuredLimit > 0
                        ? `${catPct.toFixed(0)}% used`
                        : spent > 0
                          ? 'Unallocated spend'
                          : '0% used'}
                    </span>
                  </div>

                  {configuredLimit > 0 && (
                    <div>
                      {catPct >= 80 && (
                        <div className="flex justify-end text-[11px] mb-1">
                          <span className="inline-flex items-center gap-1 font-bold text-[#E94F37]">
                            <AlertTriangle className="h-3 w-3" />
                            {catPct >= 100 ? 'Exceeded' : 'Near limit'}
                          </span>
                        </div>
                      )}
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

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EDF2EE]">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="New custom category..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="rounded-xl border border-[#DCE5DF] bg-[#F4F7F5] px-3 py-2 text-xs text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                disabled={addingCat}
                onClick={() => void handleAddCategory()}
                className="inline-flex items-center gap-1 rounded-xl border border-[#344E41] px-3 py-2 text-xs font-bold text-[#344E41] hover:bg-[#344E41] hover:text-white transition"
              >
                <Plus className="h-3.5 w-3.5" />
                {addingCat ? 'Adding...' : 'Add Category'}
              </button>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={allocationExceedsLimit}
              className="rounded-full bg-[#0F1412] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14452F] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shadow-xs"
            >
              Save Category Allocations
            </motion.button>
          </div>
        </form>
      </EditorialCard>

      <EditMonthlyLimitModal
        isOpen={editLimitOpen}
        currentLimit={masterMonthlyLimit}
        existingTotalAllocated={existingSavedAllocated}
        currency={currency}
        onClose={() => setEditLimitOpen(false)}
        onConfirm={updateMonthlySpendingLimit}
      />

      <CategoryTransactionsModal
        category={selectedCategory}
        expenses={expenses}
        allocatedAmount={
          selectedCategory
            ? (currentBudget?.categoryLimits.find(
                (cl) => cl.categoryId === selectedCategory.id
              )?.limit ?? 0)
            : 0
        }
        currency={currency}
        month={currentMonth}
        year={currentYear}
        onClose={() => setSelectedCategory(null)}
      />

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
