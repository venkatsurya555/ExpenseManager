import {
  PAYMENT_METHODS,
  expenseInputSchema,
  type ExpenseDTO,
  type ExpenseInput,
} from '@expensemanager/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import { useFinance } from '../../context/FinanceContext';
import { getCurrencySymbol } from '../../utils/currency';

interface ExpenseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingExpense?: ExpenseDTO | null;
}

const paymentLabels: Record<(typeof PAYMENT_METHODS)[number], string> = {
  CASH: 'Cash',
  UPI: 'UPI',
  CARD: 'Debit / Credit Card',
  BANK_TRANSFER: 'Bank Transfer',
  OTHER: 'Other',
};

export function ExpenseFormModal({
  isOpen,
  onClose,
  editingExpense,
}: ExpenseFormModalProps) {
  const { user } = useAuth();
  const { categories, addExpense, updateExpense } = useFinance();
  const activeCategories = categories.filter((c) => c.isActive);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseInput>({
    resolver: zodResolver(expenseInputSchema),
    defaultValues: {
      amount: 0,
      categoryId: activeCategories[0]?.id ?? '',
      description: '',
      transactionDate: new Date().toISOString().slice(0, 10),
      paymentMethod: 'UPI',
      notes: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      reset({
        amount: editingExpense.amount,
        categoryId: editingExpense.categoryId,
        description: editingExpense.description,
        transactionDate: editingExpense.transactionDate.slice(0, 10),
        paymentMethod: editingExpense.paymentMethod,
        notes: editingExpense.notes ?? '',
      });
    } else {
      reset({
        amount: undefined as unknown as number,
        categoryId: activeCategories[0]?.id ?? '',
        description: '',
        transactionDate: new Date().toISOString().slice(0, 10),
        paymentMethod: 'UPI',
        notes: '',
      });
    }
  }, [isOpen, editingExpense, reset]);

  const onSubmit = async (data: ExpenseInput) => {
    if (editingExpense) {
      await updateExpense(editingExpense.id, data);
    } else {
      await addExpense(data);
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1412]/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="w-full max-w-lg rounded-3xl bg-white border border-[#DCE5DF] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between bg-[#0F1412] text-white px-6 py-4">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#7ED957] font-semibold">
                  Quick Entry
                </p>
                <h2 className="text-lg font-bold font-display">
                  {editingExpense ? 'Edit Expense' : 'Add New Expense'}
                </h2>
              </div>
              <motion.button
                whileHover={{ rotate: 90 }}
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-white/75 hover:bg-white/10 hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                    Amount ({getCurrencySymbol(user?.preferredCurrency)})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...register('amount', { valueAsNumber: true })}
                    className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm font-bold tabular-nums text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20 transition-all"
                  />
                  {errors.amount && (
                    <p className="mt-1 text-xs font-medium text-[#E94F37]">
                      {errors.amount.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                    Transaction Date
                  </label>
                  <input
                    type="date"
                    {...register('transactionDate')}
                    className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20 transition-all"
                  />
                  {errors.transactionDate && (
                    <p className="mt-1 text-xs font-medium text-[#E94F37]">
                      {errors.transactionDate.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                    Category
                  </label>
                  <select
                    {...register('categoryId')}
                    className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20 transition-all"
                  >
                    {activeCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && (
                    <p className="mt-1 text-xs font-medium text-[#E94F37]">
                      {errors.categoryId.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                    Payment Method
                  </label>
                  <select
                    {...register('paymentMethod')}
                    className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20 transition-all"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {paymentLabels[method]}
                      </option>
                    ))}
                  </select>
                  {errors.paymentMethod && (
                    <p className="mt-1 text-xs font-medium text-[#E94F37]">
                      {errors.paymentMethod.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="e.g., Coffee & Snacks, Uber Ride"
                  {...register('description')}
                  className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20 transition-all"
                />
                {errors.description && (
                  <p className="mt-1 text-xs font-medium text-[#E94F37]">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                  Notes{' '}
                  <span className="lowercase font-normal text-[#8FA391]">
                    (optional)
                  </span>
                </label>
                <textarea
                  rows={2}
                  placeholder="Any extra context..."
                  {...register('notes')}
                  className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20 transition-all"
                />
                {errors.notes && (
                  <p className="mt-1 text-xs font-medium text-[#E94F37]">
                    {errors.notes.message}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-[#DCE5DF] px-5 py-2.5 text-sm font-semibold text-[#0F1412] hover:bg-[#F4F7F5] transition-colors"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-full bg-[#0F1412] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors disabled:opacity-60 shadow-sm"
                >
                  {editingExpense ? 'Save Changes' : 'Add Expense'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
