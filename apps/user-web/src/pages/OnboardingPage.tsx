import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency as formatMoney, fromCents, toCents } from '../utils/currency';

type OnboardingStep = 1 | 2 | 3;

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    categories,
    completeOnboardingBudget,
    addCustomCategory,
    removeCategory,
  } = useFinance();

  const currency = user?.preferredCurrency ?? 'INR';
  const [step, setStep] = useState<OnboardingStep>(1);
  const [monthlyLimitRaw, setMonthlyLimitRaw] = useState('');
  // Strictly ₹0 initial allocation per category until user manually enters amounts
  const [allocationsRaw, setAllocationsRaw] = useState<Record<string, string>>({});
  const [customName, setCustomName] = useState('');
  const [customError, setCustomError] = useState('');
  const [addingCustom, setAddingCustom] = useState(false);
  const [stepError, setStepError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const monthlyLimit = useMemo(() => {
    const num = Number(monthlyLimitRaw);
    return Number.isFinite(num) && num > 0 ? Math.round(num * 100) / 100 : 0;
  }, [monthlyLimitRaw]);

  const parsedCategoryAmounts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const cat of categories) {
      const raw = allocationsRaw[cat.id] ?? '';
      if (!raw.trim()) {
        out[cat.id] = 0;
        continue;
      }
      const num = Number(raw);
      out[cat.id] =
        Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : -1;
    }
    return out;
  }, [categories, allocationsRaw]);

  const hasNegativeOrInvalid = useMemo(
    () => Object.values(parsedCategoryAmounts).some((val) => val < 0),
    [parsedCategoryAmounts]
  );

  const totalAllocated = useMemo(() => {
    const sumCents = Object.values(parsedCategoryAmounts).reduce(
      (sum, val) => sum + (val > 0 ? toCents(val) : 0),
      0
    );
    return fromCents(sumCents);
  }, [parsedCategoryAmounts]);

  const remainingBudget = useMemo(
    () => fromCents(toCents(monthlyLimit) - toCents(totalAllocated)),
    [monthlyLimit, totalAllocated]
  );

  const allocationExceedsLimit = totalAllocated > monthlyLimit;

  const handleStep1Next = (e: FormEvent) => {
    e.preventDefault();
    setStepError('');
    if (!monthlyLimit || monthlyLimit <= 0) {
      setStepError('Please enter a valid monthly spending limit greater than ₹0.');
      return;
    }
    setStep(2);
  };

  const handleStep2Next = () => {
    setStepError('');
    if (hasNegativeOrInvalid) {
      setStepError('Category budgets must be valid non-negative numbers.');
      return;
    }
    if (allocationExceedsLimit) {
      setStepError(
        `Total category allocations (${formatMoney(
          totalAllocated,
          currency
        )}) exceed your monthly limit (${formatMoney(
          monthlyLimit,
          currency
        )}). Reduce allocations or increase your limit.`
      );
      return;
    }
    setStep(3);
  };

  const handleAddCustomCategory = async () => {
    setCustomError('');
    const trimmed = customName.trim();
    if (trimmed.length < 2) {
      setCustomError('Enter at least 2 characters for the category name.');
      return;
    }
    if (
      categories.some(
        (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setCustomError('This category already exists.');
      return;
    }
    try {
      setAddingCustom(true);
      await addCustomCategory({ name: trimmed, color: '#344E41' });
      setCustomName('');
    } catch (err) {
      setCustomError(
        err instanceof Error ? err.message : 'Unable to add category.'
      );
    } finally {
      setAddingCustom(false);
    }
  };

  const handleRemoveCategory = async (categoryId: string) => {
    if (categories.length <= 1) return;
    try {
      await removeCategory(categoryId);
      setAllocationsRaw((prev) => {
        const next = { ...prev };
        delete next[categoryId];
        return next;
      });
    } catch (err) {
      setStepError(
        err instanceof Error ? err.message : 'Unable to remove category.'
      );
    }
  };

  const handleConfirmBudget = async () => {
    setStepError('');
    if (monthlyLimit <= 0 || allocationExceedsLimit || hasNegativeOrInvalid) {
      setStepError('Please verify your monthly budget split before confirming.');
      return;
    }
    const now = new Date();
    const categoryLimits = categories.map((cat) => ({
      categoryId: cat.id,
      limit: Math.max(0, parsedCategoryAmounts[cat.id] ?? 0),
    }));

    try {
      setSubmitting(true);
      await completeOnboardingBudget({
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        totalLimit: monthlyLimit,
        categoryLimits,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setStepError(
        err instanceof Error
          ? err.message
          : 'Failed to save your monthly budget. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E6] text-[#1D2D24] px-4 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#344E41] text-[#F5F0E6] flex items-center justify-center font-bold shadow-sm">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#344E41]/70">
                First-Time Monthly Budget Setup
              </p>
              <p className="text-sm font-semibold text-[#1D2D24]">
                Welcome, {user?.name || 'there'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="text-xs font-semibold text-[#344E41] hover:text-[#E94F37] transition"
          >
            Sign out
          </button>
        </div>

        {/* Hero Heading & Step Indicator */}
        <div className="rounded-3xl bg-[#344E41] text-[#F5F0E6] p-6 sm:p-8 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C8E6C9]">
                <Sparkles className="h-3.5 w-3.5" /> Mandatory Plan Before Dashboard
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Let&apos;s plan your money!
              </h1>
              <p className="text-sm text-[#F5F0E6]/85">
                Set your monthly spending limit and decide where your money should go.
                Every number comes strictly from you — zero preloaded amounts.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-black/20 rounded-2xl p-2">
              {[
                { num: 1 as const, label: 'Limit' },
                { num: 2 as const, label: 'Split' },
                { num: 3 as const, label: 'Confirm' },
              ].map((s) => (
                <div
                  key={s.num}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    step === s.num
                      ? 'bg-[#F5F0E6] text-[#344E41]'
                      : step > s.num
                      ? 'bg-[#588157] text-white'
                      : 'text-white/65'
                  }`}
                >
                  {s.num}. {s.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        {stepError && (
          <div className="rounded-2xl border border-[#E94F37]/40 bg-[#E94F37]/10 px-4 py-3 text-sm text-[#B83320] flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{stepError}</span>
          </div>
        )}

        {/* STEP 1: Total Monthly Limit */}
        {step === 1 && (
          <form
            onSubmit={handleStep1Next}
            className="rounded-3xl bg-white border border-[#344E41]/15 p-6 sm:p-8 shadow-sm space-y-6"
          >
            <div className="space-y-2">
              <label
                htmlFor="onboarding-monthly-limit"
                className="block text-base sm:text-lg font-bold text-[#1D2D24]"
              >
                What is your total monthly spending limit? (₹)
              </label>
              <p className="text-xs text-[#344E41]/75">
                Enter your own monthly spending limit in Indian Rupees (₹). Nothing is prefilled — your confirmed amount remains constant across refreshes until you explicitly change it.
              </p>
              <div className="relative mt-3 max-w-md">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-[#344E41]">
                  ₹
                </span>
                <input
                  id="onboarding-monthly-limit"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  placeholder="Enter amount"
                  value={monthlyLimitRaw}
                  onChange={(e) => {
                    setMonthlyLimitRaw(e.target.value);
                    setStepError('');
                  }}
                  className="w-full rounded-2xl border border-[#344E41]/25 bg-[#F5F0E6]/45 pl-10 pr-4 py-3.5 text-lg font-bold text-[#1D2D24] placeholder:text-[#344E41]/40 focus:outline-none focus:ring-2 focus:ring-[#344E41]"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5F0E6] p-4 border border-[#344E41]/10 flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#344E41] shrink-0 mt-0.5" />
              <div className="text-xs text-[#344E41]/90 leading-relaxed">
                Your dashboard starts completely clean — zero sample expenses, zero assumed income, and zero preset category budgets. Only expenses you enter after setup appear.
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#344E41] text-[#F5F0E6] px-6 py-3 text-sm font-bold hover:bg-[#273B31] transition shadow-sm"
              >
                Continue to Category Split
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: Manual Category Allocations */}
        {step === 2 && (
          <div className="space-y-5">
            {/* Dynamic Sticky Remaining Banner */}
            <div className="rounded-2xl bg-white border border-[#344E41]/15 p-4 sm:p-5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#344E41]/70">
                  Total Monthly Limit
                </p>
                <p className="text-xl font-extrabold text-[#1D2D24] mt-0.5 tabular-nums">
                  {formatMoney(monthlyLimit, currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#344E41]/70">
                  Total Allocated
                </p>
                <p className="text-xl font-extrabold text-[#344E41] mt-0.5 tabular-nums">
                  {formatMoney(totalAllocated, currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#344E41]/70">
                  Remaining Unallocated
                </p>
                <p
                  className={`text-xl font-extrabold mt-0.5 tabular-nums ${
                    allocationExceedsLimit ? 'text-[#E94F37]' : 'text-[#344E41]'
                  }`}
                >
                  {formatMoney(remainingBudget, currency)}
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-[#344E41]/15 p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#1D2D24]">
                    Allocate Your Budget Across Categories
                  </h2>
                  <p className="text-xs text-[#344E41]/75">
                    Every category starts at ₹0. Enter amounts manually or leave some unallocated.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-[#344E41]/15 bg-[#F5F0E6]/40 p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color || '#344E41' }}
                        />
                        <span className="text-sm font-bold text-[#1D2D24] truncate">
                          {cat.name}
                        </span>
                      </div>
                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveCategory(cat.id)}
                          aria-label={`Remove ${cat.name}`}
                          className="p-1 rounded-lg text-[#344E41]/55 hover:text-[#E94F37] hover:bg-[#E94F37]/10 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#344E41]/75">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0"
                        aria-label={`${cat.name} allocation`}
                        value={allocationsRaw[cat.id] ?? ''}
                        onChange={(e) => {
                          setAllocationsRaw((prev) => ({
                            ...prev,
                            [cat.id]: e.target.value,
                          }));
                          setStepError('');
                        }}
                        className="w-full rounded-xl border border-[#344E41]/20 bg-white pl-7 pr-3 py-2 text-sm font-semibold text-[#1D2D24] focus:outline-none focus:ring-2 focus:ring-[#344E41]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Custom Category */}
              <div className="pt-3 border-t border-[#344E41]/10 space-y-2">
                <p className="text-xs font-bold text-[#1D2D24]">
                  Need another category? Add a custom category
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Enter custom category name"
                    value={customName}
                    onChange={(e) => {
                      setCustomName(e.target.value);
                      setCustomError('');
                    }}
                    className="flex-1 min-w-[200px] rounded-xl border border-[#344E41]/20 bg-[#F5F0E6]/40 px-3.5 py-2 text-sm text-[#1D2D24] focus:outline-none focus:ring-2 focus:ring-[#344E41]"
                  />
                  <button
                    type="button"
                    disabled={addingCustom}
                    onClick={() => void handleAddCustomCategory()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#344E41] px-4 py-2 text-xs font-bold text-[#344E41] hover:bg-[#344E41] hover:text-white transition"
                  >
                    <Plus className="h-4 w-4" />
                    {addingCustom ? 'Adding...' : 'Add Category'}
                  </button>
                </div>
                {customError && (
                  <p className="text-xs font-medium text-[#E94F37]">{customError}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setStepError('');
                    setStep(1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-[#344E41]/25 px-5 py-2.5 text-sm font-bold text-[#344E41] hover:bg-[#F5F0E6] transition"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Edit Monthly Limit
                </button>

                <button
                  type="button"
                  disabled={allocationExceedsLimit}
                  onClick={handleStep2Next}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#344E41] text-[#F5F0E6] px-6 py-3 text-sm font-bold hover:bg-[#273B31] disabled:opacity-45 disabled:cursor-not-allowed transition shadow-sm"
                >
                  Review Budget Summary
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Review & Confirm My Budget */}
        {step === 3 && (
          <div className="rounded-3xl bg-white border border-[#344E41]/15 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#1D2D24]">
                  Confirm Your Monthly Budget
                </h2>
                <p className="text-xs text-[#344E41]/75">
                  Review your monthly spending limit and category split before entering your dashboard.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs font-bold text-[#344E41] underline hover:text-[#E94F37]"
              >
                Edit Allocations
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-[#F5F0E6] p-4 border border-[#344E41]/15">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#344E41]/70">
                  Total Monthly Limit
                </p>
                <p className="text-xl font-extrabold text-[#1D2D24] mt-0.5">
                  {formatMoney(monthlyLimit, currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#344E41]/70">
                  Allocated to Categories
                </p>
                <p className="text-xl font-extrabold text-[#344E41] mt-0.5">
                  {formatMoney(totalAllocated, currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#344E41]/70">
                  Remaining Unallocated
                </p>
                <p className="text-xl font-extrabold text-[#1D2D24] mt-0.5">
                  {formatMoney(remainingBudget, currency)}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#344E41]/10 rounded-2xl border border-[#344E41]/15 overflow-hidden">
              {categories.map((cat) => {
                const amount = parsedCategoryAmounts[cat.id] ?? 0;
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between px-4 py-3 text-sm bg-white"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.color || '#344E41' }}
                      />
                      <span className="font-semibold text-[#1D2D24]">
                        {cat.name}
                      </span>
                    </div>
                    <span
                      className={`font-bold tabular-nums ${
                        amount > 0 ? 'text-[#344E41]' : 'text-[#344E41]/45'
                      }`}
                    >
                      {formatMoney(amount, currency)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[#344E41]/25 px-5 py-3 text-sm font-bold text-[#344E41] hover:bg-[#F5F0E6] transition"
              >
                <ArrowLeft className="h-4 w-4" />
                Back &amp; Edit
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmBudget()}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#344E41] text-[#F5F0E6] px-7 py-3.5 text-sm font-bold hover:bg-[#273B31] disabled:opacity-50 transition shadow-md"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Saving Budget...' : 'Confirm My Budget'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
