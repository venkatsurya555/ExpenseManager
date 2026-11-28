import type { UserStatus } from '@expensemanager/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Search, ShieldAlert, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdminCard, PageTransition } from '../components/ds/MotionPrimitives';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAdminPlatform } from '../context/AdminPlatformContext';
import type { AdminManagedUser } from '../data/adminDemoData';

export function UsersManagementPage() {
  const { users, updateUserStatus } = useAdminPlatform();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | UserStatus>('ALL');
  const [selectedUser, setSelectedUser] = useState<AdminManagedUser | null>(null);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (
        search.trim() &&
        !u.name.toLowerCase().includes(search.toLowerCase()) &&
        !u.email.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [users, search, statusFilter]);

  const handleStatusChange = async (userId: string, nextStatus: UserStatus) => {
    await updateUserStatus(userId, nextStatus);
    if (selectedUser?.id === userId) {
      setSelectedUser((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
          Directory &amp; Governance
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
          User Management
        </h1>
        <p className="text-sm text-[#5A6A62]">
          Inspect user metadata and activate, deactivate, or suspend accounts.
        </p>
      </div>

      {/* Search & Filter */}
      <AdminCard className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 flex items-center">
          <Search className="h-4 w-4 text-[#5A6A62] absolute left-4 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name or email..."
            className="w-full h-10 rounded-full border border-[#DCE5DF] bg-[#F4F7F5] pl-10 pr-4 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7ED957]/40"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | UserStatus)}
          className="h-10 py-2 leading-tight rounded-full border border-[#DCE5DF] bg-[#F4F7F5] px-4 text-sm font-medium text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="DEACTIVATED">Deactivated</option>
        </select>
      </AdminCard>

      {/* Users Table */}
      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#EDF3EF] border-b border-[#DCE5DF] text-xs uppercase text-[#14452F]">
              <tr>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Registered</th>
                <th className="py-3.5 px-4">Activity</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF3EF]">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-[#F4F7F5] transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-[#0F1412]">{u.name}</p>
                    <p className="text-xs text-[#5A6A62]">{u.email}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#5A6A62] whitespace-nowrap">
                    {new Date(u.registeredAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="tabular-nums text-[#0F1412] font-semibold">
                      {u.transactionCount}
                    </span>{' '}
                    <span className="text-xs text-[#5A6A62]">
                      ({u.preferredCurrency})
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(u)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DCE5DF] bg-white px-3 py-1 text-xs font-semibold text-[#0F1412] hover:bg-[#EDF3EF]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>

                      {u.status !== 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(u.id, 'ACTIVE')}
                          className="rounded-full bg-[#E5F7DC] border border-[#7ED957]/60 px-3 py-1 text-xs font-bold text-[#14452F] hover:bg-[#D4F0C6]"
                        >
                          {u.status === 'SUSPENDED' ? 'Reactivate' : 'Activate'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(u.id, 'DEACTIVATED')}
                            className="rounded-full border border-[#DCE5DF] px-3 py-1 text-xs font-semibold text-[#5A6A62] hover:bg-[#EDF3EF]"
                          >
                            Deactivate
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(u.id, 'SUSPENDED')}
                            className="rounded-full bg-[#FDF0ED] border border-[#E94F37]/30 px-3 py-1 text-xs font-bold text-[#E94F37] hover:bg-[#FCE9E5]"
                          >
                            Suspend
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* Account Details Modal */}
      <AnimatePresence>
        {selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1412]/55 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="w-full max-w-md rounded-3xl bg-white border border-[#DCE5DF] shadow-2xl overflow-hidden"
            >
              <div className="relative overflow-hidden flex items-center justify-between emerald-stripes-bg text-white px-6 py-4">
                <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
                <h2 className="relative z-10 text-base font-bold font-display">
                  User Account Details
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="relative z-10 rounded-full p-1.5 text-[#D8E6DD] hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold font-display text-[#0F1412] text-base">
                      {selectedUser.name}
                    </p>
                    <p className="text-xs text-[#5A6A62]">
                      {selectedUser.email}
                    </p>
                  </div>
                  <StatusBadge status={selectedUser.status} />
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DF] p-4 text-xs">
                  <div>
                    <p className="text-[#5A6A62]">Registered Date</p>
                    <p className="font-bold text-[#0F1412] mt-0.5">
                      {new Date(selectedUser.registeredAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5A6A62]">Last Active</p>
                    <p className="font-bold text-[#0F1412] mt-0.5">
                      {new Date(selectedUser.lastActiveAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5A6A62]">Preferred Currency</p>
                    <p className="font-bold text-[#0F1412] mt-0.5">
                      {selectedUser.preferredCurrency}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5A6A62]">Total Transactions</p>
                    <p className="font-bold text-[#0F1412] mt-0.5 tabular-nums">
                      {selectedUser.transactionCount}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#EDF5F0] border border-[#CFE0D6] p-3 flex items-start gap-2 text-xs text-[#14452F]">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#E94F37]" />
                  <span>
                    Privacy Policy: Individual transaction descriptions and
                    personal financial records remain strictly private.
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
