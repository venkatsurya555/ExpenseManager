import type { UserStatus } from '@expensemanager/shared';
import { Eye, Search, ShieldAlert, X } from 'lucide-react';
import { useMemo, useState } from 'react';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          User Management
        </h1>
        <p className="text-sm text-slate-500">
          View registered users, inspect account metadata, and activate,
          deactivate, or suspend accounts.
        </p>
      </div>

      {/* Search & Status Filters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name or email..."
            className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | UserStatus)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="DEACTIVATED">Deactivated</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-3.5 px-5">User</th>
                <th className="py-3.5 px-5">Registered</th>
                <th className="py-3.5 px-5">Currency</th>
                <th className="py-3.5 px-5">Transactions</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5">
                    <p className="font-medium text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 whitespace-nowrap">
                    {new Date(u.registeredAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-700">
                    {u.preferredCurrency}
                  </td>
                  <td className="py-3.5 px-5 text-slate-700">
                    {u.transactionCount}
                  </td>
                  <td className="py-3.5 px-5">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>

                      {u.status !== 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(u.id, 'ACTIVE')}
                          className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          {u.status === 'SUSPENDED' ? 'Reactivate' : 'Activate'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(u.id, 'DEACTIVATED')}
                            className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Deactivate
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(u.id, 'SUSPENDED')}
                            className="rounded-lg bg-red-50 border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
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
      </div>

      {/* User Account Details Modal (Privacy-Respecting: Metadata Only) */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                User Account Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900 text-base">
                    {selectedUser.name}
                  </p>
                  <p className="text-xs text-slate-500">{selectedUser.email}</p>
                </div>
                <StatusBadge status={selectedUser.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
                <div>
                  <p className="text-slate-500">Registered Date</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {new Date(selectedUser.registeredAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Last Active</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {new Date(selectedUser.lastActiveAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Preferred Currency</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {selectedUser.preferredCurrency}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Total Transactions</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {selectedUser.transactionCount}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 flex items-start gap-2 text-xs text-blue-800">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Privacy Policy: Individual transaction descriptions and personal
                  financial records are hidden from administrators.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
