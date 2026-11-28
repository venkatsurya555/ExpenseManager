import {
  PAYMENT_METHODS,
  expenseInputSchema,
  type ExpenseDTO,
  type ExpenseInput,
} from '@expensemanager/shared';
import { zodResolver } from '@hookform/resolvers/zod';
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

  if (!isOpen) return null;

  const onSubmit = async (data: ExpenseInput) => {
    if (editingExpense) {
      await updateExpense(editingExpense.id, data);
    } else {
      await addExpense(data);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {editingExpense ? 'Edit Expense' : 'Add New Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Amount ({getCurrencySymbol(user?.preferredCurrency)})
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                {...register('amount', { valueAsNumber: true })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.amount && (
                <p className="mt-1 text-xs text-red-600">{errors.amount.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Transaction Date
              </label>
              <input
                type="date"
                {...register('transactionDate')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.transactionDate && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.transactionDate.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                {...register('categoryId')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {activeCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.categoryId.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Payment Method
              </label>
              <select
                {...register('paymentMethod')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {paymentLabels[method]}
                  </option>
                ))}
              </select>
              {errors.paymentMethod && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.paymentMethod.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <input
              type="text"
              placeholder="e.g., Groceries, Metro pass, Textbooks"
              {...register('description')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">
                {errors.description.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notes <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="Any extra context..."
              {...register('notes')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {errors.notes && (
              <p className="mt-1 text-xs text-red-600">{errors.notes.message}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {editingExpense ? 'Save Changes' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
