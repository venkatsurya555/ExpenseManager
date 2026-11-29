import type { CategoryDTO, CurrencyCode, ExpenseDTO } from '@expensemanager/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Receipt, X } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { formatCurrency } from '../../utils/currency';

interface CategoryTransactionsModalProps {
  category: CategoryDTO | null;
  expenses: ExpenseDTO[];
  allocatedAmount: number;
  currency: CurrencyCode;
  month: number;
  year: number;
  onClose: () => void;
}

export function CategoryTransactionsModal({
  category,
  expenses,
  allocatedAmount,
  currency,
  month,
  year,
  onClose,
}: CategoryTransactionsModalProps) {
  useEffect(() => {
    if (!category) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [category, onClose]);

  const matchingTransactions = useMemo(() => {
    if (!category) return [];
    return expenses
      .filter((exp) => {
        if (exp.categoryId !== category.id) return false;
        const d = new Date(exp.transactionDate);
        return d.getMonth() + 1 === month && d.getFullYear() === year;
      })
      .sort(
        (a, b) =>
          new Date(b.transactionDate).getTime() -
          new Date(a.transactionDate).getTime()
      );
  }, [category, expenses, month, year]);

  const spentAmount = useMemo(
    () => matchingTransactions.reduce((sum, tx) => sum + tx.amount, 0),
    [matchingTransactions]
  );

  const remainingAmount = allocatedAmount - spentAmount;

  return (
    <AnimatePresence>
      {category && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-modal-title"
        >
          {/* Blurred backdrop closing modal on click */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0F1412]/55 backdrop-blur-sm"
          />

          {/* Floating card (desktop centered / mobile bottom sheet) */}
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full sm:max-w-2xl max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#F5F0E6] text-[#1D2D24] border border-[#344E41]/20 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 bg-[#344E41] text-[#F5F0E6] px-6 py-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#C8E6C9]">
                    Category Transaction Details
                  </p>
                  {matchingTransactions.length > 0 && (
                    <span className="rounded-full bg-[#7ED957] text-[#0F1412] px-2.5 py-0.5 text-[10px] font-extrabold">
                      {matchingTransactions.length}{' '}
                      {matchingTransactions.length === 1
                        ? 'transaction'
                        : 'transactions'}
                    </span>
                  )}
                </div>
                <h2
                  id="category-modal-title"
                  className="text-lg sm:text-xl font-extrabold uppercase tracking-tight"
                >
                  {category.name} — TRANSACTION HISTORY
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close transaction history"
                className="rounded-full bg-white/10 p-2 text-[#F5F0E6] hover:bg-white/20 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Summary Strip: Allocated / Spent / Remaining */}
            <div className="grid grid-cols-3 gap-3 px-6 py-4 bg-white/75 border-b border-[#344E41]/10">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#344E41]/70">
                  Allocated
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-extrabold tabular-nums text-[#1D2D24]">
                  {formatCurrency(allocatedAmount, currency)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#344E41]/70">
                  Spent
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-extrabold tabular-nums text-[#E94F37]">
                  {formatCurrency(spentAmount, currency)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#344E41]/70">
                  Remaining
                </p>
                <p
                  className={`mt-0.5 text-sm sm:text-base font-extrabold tabular-nums ${
                    remainingAmount < 0 ? 'text-[#E94F37]' : 'text-[#344E41]'
                  }`}
                >
                  {formatCurrency(remainingAmount, currency)}
                </p>
              </div>
            </div>

            {/* Body: Table or Clean Empty State */}
            <div className="flex-1 overflow-y-auto px-6 py-5 bg-white">
              {matchingTransactions.length === 0 ? (
                <div className="py-10 text-center space-y-2.5">
                  <div className="mx-auto h-11 w-11 rounded-2xl bg-[#F5F0E6] text-[#344E41] flex items-center justify-center">
                    <Receipt className="h-5 w-5" />
                  </div>
                  <p className="text-base font-bold text-[#1D2D24]">
                    No transactions yet.
                  </p>
                  <p className="text-xs text-[#344E41]/75 max-w-sm mx-auto">
                    You haven&apos;t recorded any expenses in this category.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#344E41]/15 text-[11px] font-bold uppercase tracking-wider text-[#344E41]/70">
                        <th className="py-2.5 pr-4">Date</th>
                        <th className="py-2.5 pr-4">Description</th>
                        <th className="py-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2EE]">
                      {matchingTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-[#F5F0E6]/40">
                          <td className="py-3 pr-4 whitespace-nowrap text-xs text-[#627369]">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-[#344E41]/60" />
                              {new Date(tx.transactionDate).toLocaleDateString(
                                'en-IN',
                                {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                }
                              )}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-[#1D2D24]">
                              {tx.description}
                            </p>
                          </td>
                          <td className="py-3 text-right font-extrabold tabular-nums text-[#E94F37] whitespace-nowrap">
                            -{formatCurrency(tx.amount, tx.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
