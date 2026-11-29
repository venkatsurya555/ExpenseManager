import { PAYMENT_METHODS, type ExpenseDTO } from '@expensemanager/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CategoryIconBadge } from '../components/ds/CategoryIcon';
import { EditorialCard, PageTransition } from '../components/ds/MotionPrimitives';
import { OrganicEmptyState } from '../components/ds/OrganicEmptyState';
import { ExpenseFormModal } from '../components/ui/ExpenseFormModal';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../utils/currency';

const PAGE_SIZE = 12;

function formatGroupDate(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);
  const targetStr = isoDate.slice(0, 10);

  if (targetStr === todayStr) return 'Today';
  if (targetStr === yesterdayStr) return 'Yesterday';
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function ExpensesPage() {
  const { user } = useAuth();
  const {
    expenses,
    categories,
    deleteExpense,
    currentBudget,
    standardMonthlyLimit,
    currentMonthSpent,
    remainingBalance,
  } = useFinance();
  const masterMonthlyLimit =
    currentBudget?.totalLimit ??
    user?.monthlySpendingLimit ??
    standardMonthlyLimit;
  const currency = user?.preferredCurrency ?? 'INR';

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseDTO | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return expenses
      .filter((exp) => {
        if (
          search.trim() &&
          !exp.description.toLowerCase().includes(search.toLowerCase()) &&
          !(exp.notes ?? '').toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        if (categoryFilter !== 'ALL' && exp.categoryId !== categoryFilter) {
          return false;
        }
        if (paymentFilter !== 'ALL' && exp.paymentMethod !== paymentFilter) {
          return false;
        }
        const isoDate = exp.transactionDate.slice(0, 10);
        if (startDate && isoDate < startDate) return false;
        if (endDate && isoDate > endDate) return false;
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.transactionDate).getTime() -
          new Date(a.transactionDate).getTime()
      );
  }, [expenses, search, categoryFilter, paymentFilter, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Group paginated transactions by Today / Yesterday / Date (like Reference Image 1)
  const grouped = useMemo(() => {
    const groups: Array<{ label: string; items: ExpenseDTO[] }> = [];
    for (const exp of paginated) {
      const label = formatGroupDate(exp.transactionDate);
      const last = groups.at(-1);
      if (last && last.label === label) {
        last.items.push(exp);
      } else {
        groups.push({ label, items: [exp] });
      }
    }
    return groups;
  }, [paginated]);

  const filteredTotal = filtered.reduce((sum, e) => sum + e.amount, 0);

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (expense: ExpenseDTO) => {
    setEditingExpense(expense);
    setModalOpen(true);
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
    setPaymentFilter('ALL');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const pillMethods = [
    { key: 'ALL', label: 'All' },
    ...PAYMENT_METHODS.map((pm) => ({
      key: pm,
      label: pm === 'BANK_TRANSFER' ? 'Bank' : pm === 'OTHER' ? 'Other' : pm,
    })),
  ];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
            Timeline Ledger
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
            Transactions
          </h1>
          <p className="text-sm text-[#627369]">
            Filter by payment method, category, or date range.
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0F1412] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14452F] shadow-sm"
        >
          <Plus className="h-4 w-4 text-[#7ED957]" />
          Add Expense
        </motion.button>
      </div>

      {/* Synchronized Master Monthly Limit Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[#344E41] text-[#F5F0E6] px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/75">
            Monthly Spending Limit
          </p>
          <p className="mt-0.5 text-base font-extrabold tabular-nums">
            {formatCurrency(masterMonthlyLimit, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DCE5DF] px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#627369]">
            Actual Monthly Expenses
          </p>
          <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#E94F37]">
            {formatCurrency(currentMonthSpent, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#DCE5DF] px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#627369]">
            Remaining Monthly Budget
          </p>
          <p
            className={`mt-0.5 text-base font-extrabold tabular-nums ${
              remainingBalance < 0 ? 'text-[#E94F37]' : 'text-[#14452F]'
            }`}
          >
            {formatCurrency(remainingBalance, currency)}
          </p>
        </div>
      </div>

      {/* Payment Method Animated Pills (Reference Image 1) */}
      <div className="flex flex-wrap items-center gap-2">
        {pillMethods.map((tab) => {
          const active = paymentFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setPaymentFilter(tab.key);
                setPage(1);
              }}
              className={`relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors border ${
                active
                  ? 'border-[#14452F] text-[#0F1412]'
                  : 'border-[#DCE5DF] bg-white text-[#627369] hover:text-[#0F1412]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="tx-payment-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#DCECE3]"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search, Category & Date Filters */}
      <EditorialCard className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <div className="relative lg:col-span-2 flex items-center">
            <Search className="h-4 w-4 text-[#627369] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search description or notes..."
              className="w-full h-10 rounded-full border border-[#DCE5DF] bg-[#F4F7F5] pl-10 pr-4 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-full border border-[#DCE5DF] bg-[#F4F7F5] px-4 text-sm text-[#0F1412] focus:border-[#14452F] focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleResetFilters}
            className="h-10 rounded-full border border-[#DCE5DF] bg-white px-4 text-sm font-semibold text-[#0F1412] hover:bg-[#F4F7F5] whitespace-nowrap transition-colors"
          >
            Clear Filters
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#627369]">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
              <span>From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#DCE5DF] bg-[#F4F7F5] px-2.5 py-1 text-[#0F1412]"
              />
            </label>
            <label className="flex items-center gap-2">
              <span>To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#DCE5DF] bg-[#F4F7F5] px-2.5 py-1 text-[#0F1412]"
              />
            </label>
          </div>
          <p className="font-medium text-[#14452F]">
            Showing {filtered.length} transactions • Total:{' '}
            <span className="font-extrabold font-display tabular-nums text-[#0F1412]">
              {formatCurrency(filteredTotal, currency)}
            </span>
          </p>
        </div>
      </EditorialCard>

      {/* Grouped Transaction Cards */}
      {grouped.length === 0 ? (
        <EditorialCard className="p-4">
          <OrganicEmptyState
            title={
              expenses.length === 0
                ? 'No transactions yet'
                : 'No matching transactions'
            }
            description={
              expenses.length === 0
                ? 'No transactions yet. Add your first expense to start tracking.'
                : 'Try clearing your active filters or record a new expense.'
            }
            action={
              <button
                type="button"
                onClick={handleOpenAdd}
                className="rounded-full bg-[#0F1412] px-5 py-2 text-xs font-semibold text-white hover:bg-[#14452F]"
              >
                Add Expense
              </button>
            }
          />
        </EditorialCard>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <div key={group.label} className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#627369] px-1">
                {group.label}
              </p>

              <EditorialCard className="divide-y divide-[#EDF2EE] overflow-hidden">
                <AnimatePresence initial={false}>
                  {group.items.map((exp) => {
                    const cat = categories.find((c) => c.id === exp.categoryId);
                    const isExpanded = expandedId === exp.id;
                    return (
                      <motion.div
                        key={exp.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-5 py-3.5 hover:bg-[#F4F7F5]/80 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : exp.id)
                            }
                            className="flex items-center gap-3.5 text-left min-w-0 flex-1"
                          >
                            <CategoryIconBadge
                              icon={cat?.icon ?? 'tag'}
                              color={cat?.color ?? exp.categoryColor ?? '#14452F'}
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-sm text-[#0F1412] truncate">
                                {exp.description}
                              </p>
                              <p className="mt-0.5 text-xs text-[#627369]">
                                {exp.categoryName} • {exp.paymentMethod}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center justify-between sm:justify-end gap-4">
                            <div className="text-right">
                              <span className="block text-sm font-extrabold font-display tabular-nums text-[#0F1412]">
                                -{formatCurrency(exp.amount, currency)}
                              </span>
                              <span className="block text-[11px] text-[#8A9990]">
                                {new Date(exp.transactionDate).toLocaleDateString()}
                              </span>
                            </div>

                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedId(isExpanded ? null : exp.id)
                                }
                                className="rounded-full p-1.5 text-[#627369] hover:bg-[#DCECE3]"
                                aria-label="Inspect transaction details"
                              >
                                <ChevronDown
                                  className={`h-4 w-4 transition-transform ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(exp)}
                                className="rounded-full p-1.5 text-[#14452F] hover:bg-[#DCECE3]"
                                aria-label="Edit expense"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteExpense(exp.id)}
                                className="rounded-full p-1.5 text-[#627369] hover:bg-[#FDF3F1] hover:text-[#E94F37]"
                                aria-label="Delete expense"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="mt-3 ml-0 sm:ml-14 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DF] p-3.5 text-xs text-[#14452F] flex flex-wrap gap-x-6 gap-y-1">
                                <span>
                                  <strong>Currency:</strong> {exp.currency}
                                </span>
                                <span>
                                  <strong>Logged:</strong>{' '}
                                  {new Date(exp.createdAt).toLocaleString()}
                                </span>
                                <span>
                                  <strong>Notes:</strong>{' '}
                                  {exp.notes ? exp.notes : 'No notes added'}
                                </span>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </EditorialCard>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-2 py-2 text-xs text-[#627369]">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-[#DCE5DF] bg-white px-4 py-1.5 font-semibold text-[#0F1412] disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-full border border-[#DCE5DF] bg-white px-4 py-1.5 font-semibold text-[#0F1412] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <ExpenseFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        editingExpense={editingExpense}
      />
    </PageTransition>
  );
}
