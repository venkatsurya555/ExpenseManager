import type { CurrencyCode } from '@expensemanager/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Lock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatCurrency, fromCents, getCurrencySymbol, toCents } from '../../utils/currency';

interface EditMonthlyLimitModalProps {
  isOpen: boolean;
  currentLimit: number;
  existingTotalAllocated: number;
  currency: CurrencyCode;
  onClose: () => void;
  onConfirm: (newLimit: number) => Promise<void>;
}

export function EditMonthlyLimitModal({
  isOpen,
  currentLimit,
  existingTotalAllocated,
  currency,
  onClose,
  onConfirm,
}: EditMonthlyLimitModalProps) {
  const [step, setStep] = useState<'edit' | 'confirm'>('edit');
  const [limitInput, setLimitInput] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setStep('edit');
    setLimitInput(currentLimit > 0 ? String(currentLimit) : '');
    setError('');
  }, [isOpen, currentLimit]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const parsedLimit = Number(limitInput);
  const isValidPositive = Number.isFinite(parsedLimit) && parsedLimit > 0;
  const roundedLimit = isValidPositive
    ? Math.round(parsedLimit * 100) / 100
    : 0;
  const exceedsAllocations =
    isValidPositive && roundedLimit < existingTotalAllocated;
  const newUnallocated = isValidPositive
    ? fromCents(toCents(roundedLimit) - toCents(existingTotalAllocated))
    : 0;

  const handleProceedToConfirm = () => {
    setError('');
    if (!isValidPositive) {
      setError('Enter a valid monthly spending limit greater than ₹0.');
      return;
    }
    if (exceedsAllocations) {
      setError(
        `Existing category allocations total ${formatCurrency(
          existingTotalAllocated,
          currency
        )}, which exceeds ${formatCurrency(
          roundedLimit,
          currency
        )}. Manually adjust your category allocations first — they are never changed automatically.`
      );
      return;
    }
    setStep('confirm');
  };

  const handleSave = async () => {
    setError('');
    try {
      setSaving(true);
      await onConfirm(roundedLimit);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to update monthly limit. Saved value remains unchanged.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-limit-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0F1412]/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-md rounded-3xl bg-[#F5F0E6] text-[#1D2D24] border border-[#344E41]/20 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between bg-[#344E41] text-[#F5F0E6] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-[#7ED957]" />
                <h2 id="edit-limit-title" className="text-base font-extrabold">
                  Edit Monthly Spending Limit
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-white/80 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 bg-white">
              {error && (
                <div className="rounded-2xl border border-[#E94F37]/40 bg-[#FDF3F1] px-3.5 py-2.5 text-xs font-semibold text-[#C93B25] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {step === 'edit' ? (
                <>
                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F5F0E6]/70 p-3.5 text-xs">
                    <div>
                      <p className="text-[#344E41]/75 font-semibold">
                        Current Limit
                      </p>
                      <p className="mt-0.5 font-extrabold text-[#1D2D24] tabular-nums">
                        {formatCurrency(currentLimit, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#344E41]/75 font-semibold">
                        Current Allocations
                      </p>
                      <p className="mt-0.5 font-extrabold text-[#344E41] tabular-nums">
                        {formatCurrency(existingTotalAllocated, currency)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="new-monthly-limit-input"
                      className="block text-xs font-bold uppercase tracking-wider text-[#344E41] mb-1.5"
                    >
                      New Monthly Spending Limit ({getCurrencySymbol(currency)})
                    </label>
                    <input
                      id="new-monthly-limit-input"
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="Enter amount"
                      value={limitInput}
                      onChange={(e) => {
                        setLimitInput(e.target.value);
                        setError('');
                      }}
                      className="w-full rounded-2xl border border-[#344E41]/25 bg-[#F5F0E6]/40 px-4 py-2.5 text-base font-bold text-[#1D2D24] focus:outline-none focus:ring-2 focus:ring-[#344E41]"
                    />
                  </div>

                  {exceedsAllocations && (
                    <div className="rounded-2xl border border-[#E94F37]/45 bg-[#FDF3F1] p-3 text-xs text-[#C93B25] space-y-1">
                      <p className="font-bold">
                        Category allocations exceed new limit
                      </p>
                      <p>
                        Your category splits total{' '}
                        {formatCurrency(existingTotalAllocated, currency)}.
                        Allocations are never adjusted automatically — manually reduce your category budgets on the Budgets page first, or enter a higher limit.
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-full border border-[#344E41]/25 px-4 py-2 text-xs font-bold text-[#344E41] hover:bg-[#F5F0E6]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!isValidPositive || exceedsAllocations}
                      onClick={handleProceedToConfirm}
                      className="rounded-full bg-[#344E41] px-5 py-2 text-xs font-bold text-[#F5F0E6] hover:bg-[#273B31] disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      Review Change
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl bg-[#F5F0E6] p-4 space-y-2.5 text-xs border border-[#344E41]/15">
                    <div className="flex justify-between">
                      <span className="text-[#344E41]/75">Previous Limit</span>
                      <span className="font-bold text-[#1D2D24] tabular-nums">
                        {formatCurrency(currentLimit, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#344E41]/75">New Monthly Limit</span>
                      <span className="font-extrabold text-[#344E41] tabular-nums">
                        {formatCurrency(roundedLimit, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#344E41]/75">
                        Existing Category Allocations (Unchanged)
                      </span>
                      <span className="font-bold text-[#1D2D24] tabular-nums">
                        {formatCurrency(existingTotalAllocated, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#344E41]/15">
                      <span className="font-bold text-[#1D2D24]">
                        Unallocated Budget
                      </span>
                      <span className="font-extrabold text-[#344E41] tabular-nums">
                        {formatCurrency(newUnallocated, currency)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#5A6B61]">
                    Confirming saves this limit across Dashboard, Budgets, Analytics, Expenses, and Savings without modifying your category allocations or transaction history.
                  </p>

                  <div className="flex justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep('edit')}
                      className="rounded-full border border-[#344E41]/25 px-4 py-2 text-xs font-bold text-[#344E41] hover:bg-[#F5F0E6]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSave()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#344E41] px-5 py-2 text-xs font-bold text-[#F5F0E6] hover:bg-[#273B31] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#7ED957]" />
                      {saving ? 'Saving...' : 'Confirm Monthly Limit'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
