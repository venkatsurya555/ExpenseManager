import { budgetInputSchema, type BudgetInput } from '@expensemanager/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, PiggyBank } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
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
      totalLimit: currentBudget?.totalLimit ?? 25000,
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
      totalLimit: currentBudget?.totalLimit ?? 25000,
      categoryLimits: activeCategories.map((c) => ({
        categoryId: c.id,
        limit:
          currentBudget?.categoryLimits.find((cl) => cl.categoryId === c.id)
            ?.limit ?? 0,
      })),
    });
  }, [currentBudget, currentMonth, currentYear, reset]);

  const onSubmit = async (data: BudgetInput) => {
    const cleaned: BudgetInput = {
      ...data,
      categoryLimits: data.categoryLimits.filter((cl) => cl.limit > 0),
    };
    await saveBudget(cleaned);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  // Compute current month spend per category
  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const exp of expenses) {
      const d = new Date(exp.transactionDate);
      if (d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear) {
        map.set(exp.categoryId, (map.get(exp.categoryId) ?? 0) + exp.amount);
      }
    }
    return map;
  }, [expenses, currentMonth, currentYear]);

  // Budget history enriched with actual spend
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Budget Management
        </h1>
        <p className="text-sm text-slate-500">
          Set your overall monthly limit, configure category caps, and review
          past months.
        </p>
      </div>

      {/* Current Budget Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Current Month Limit
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(currentBudget?.totalLimit ?? 0, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Available Balance
          </p>
          <p
            className={`mt-2 text-2xl font-bold ${
              remainingBalance < 0 ? 'text-red-600' : 'text-emerald-600'
            }`}
          >
            {formatCurrency(remainingBalance, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Utilization ({formatCurrency(currentMonthSpent, currency)} spent)
          </p>
          <p
            className={`mt-2 text-2xl font-bold ${
              utilizationPercent >= 100
                ? 'text-red-600'
                : utilizationPercent >= 80
                  ? 'text-amber-600'
                  : 'text-slate-900'
            }`}
          >
            {utilizationPercent}%
          </p>
        </div>
      </div>

      {/* Edit / Create Monthly Budget Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <PiggyBank className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">
              {now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}{' '}
              Budget Configuration
            </h2>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <CheckCircle2 className="h-4 w-4" />
              Budget saved
            </span>
          )}
        </div>

        <div className="max-w-sm">
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Total Monthly Spending Limit ({getCurrencySymbol(currency)})
          </label>
          <input
            type="number"
            step="0.01"
            {...register('totalLimit', { valueAsNumber: true })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          {errors.totalLimit && (
            <p className="mt-1 text-xs text-red-600">
              {errors.totalLimit.message}
            </p>
          )}
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-1">
            Category-wise Limits (Optional — set 0 for no cap)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Compare each category&apos;s limit against your actual spending this
            month.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeCategories.map((cat, index) => {
              const spent = spentByCategory.get(cat.id) ?? 0;
              const configuredLimit =
                currentBudget?.categoryLimits.find(
                  (cl) => cl.categoryId === cat.id
                )?.limit ?? 0;
              const catPct =
                configuredLimit > 0 ? (spent / configuredLimit) * 100 : 0;

              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-slate-900 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="text-xs text-slate-500 shrink-0">
                      Spent: {formatCurrency(spent, currency)}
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
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                    placeholder="0"
                  />

                  {configuredLimit > 0 && (
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-500">
                          {catPct.toFixed(0)}% used
                        </span>
                        {catPct >= 80 && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <AlertTriangle className="h-3 w-3" />
                            {catPct >= 100 ? 'Exceeded' : 'Near limit'}
                          </span>
                        )}
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            catPct >= 100
                              ? 'bg-red-600'
                              : catPct >= 80
                                ? 'bg-amber-500'
                                : 'bg-emerald-600'
                          }`}
                          style={{ width: `${Math.min(catPct, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            Save Monthly Budget
          </button>
        </div>
      </form>

      {/* Budget History */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          Budget History
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Month</th>
                <th className="py-3 pr-4">Budget Limit</th>
                <th className="py-3 pr-4">Total Spent</th>
                <th className="py-3 pr-4">Utilization</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {budgetHistory.map((b) => {
                const label = new Date(b.year, b.month - 1, 1).toLocaleDateString(
                  'en-US',
                  { month: 'long', year: 'numeric' }
                );
                return (
                  <tr key={b.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{label}</td>
                    <td className="py-3 pr-4">
                      {formatCurrency(b.totalLimit, b.currency)}
                    </td>
                    <td className="py-3 pr-4">
                      {formatCurrency(b.spent, b.currency)}
                    </td>
                    <td className="py-3 pr-4">{b.pct.toFixed(1)}%</td>
                    <td className="py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          b.pct > 100
                            ? 'bg-red-50 text-red-700'
                            : b.pct >= 80
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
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
      </div>
    </div>
  );
}
