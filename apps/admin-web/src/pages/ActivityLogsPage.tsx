import { useState } from 'react';
import { useAdminPlatform } from '../context/AdminPlatformContext';

export function ActivityLogsPage() {
  const { activityLogs } = useAdminPlatform();
  const [targetFilter, setTargetFilter] = useState('ALL');

  const filtered = activityLogs.filter(
    (log) => targetFilter === 'ALL' || log.targetType === targetFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Admin Activity Logs
          </h1>
          <p className="text-sm text-slate-500">
            Audit trail of account status updates, category modifications,
            announcements, and settings changes.
          </p>
        </div>

        <select
          value={targetFilter}
          onChange={(e) => setTargetFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="ALL">All Target Types</option>
          <option value="USER">USER</option>
          <option value="CATEGORY">CATEGORY</option>
          <option value="NOTIFICATION">NOTIFICATION</option>
          <option value="FEEDBACK">FEEDBACK</option>
          <option value="SYSTEM">SYSTEM</option>
        </select>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Timestamp</th>
                <th className="py-3.5 px-5">Admin</th>
                <th className="py-3.5 px-5">Action</th>
                <th className="py-3.5 px-5">Target</th>
                <th className="py-3.5 px-5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-5 font-medium text-slate-900 whitespace-nowrap">
                    {log.adminName}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs font-semibold text-blue-600 whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="py-3.5 px-5 text-xs font-medium text-slate-600">
                    {log.targetType}
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
