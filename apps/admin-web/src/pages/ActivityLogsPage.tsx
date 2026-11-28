import { useState } from 'react';
import { AdminCard, PageTransition } from '../components/ds/MotionPrimitives';
import { useAdminPlatform } from '../context/AdminPlatformContext';

export function ActivityLogsPage() {
  const { activityLogs } = useAdminPlatform();
  const [targetFilter, setTargetFilter] = useState('ALL');

  const filtered = activityLogs.filter(
    (log) => targetFilter === 'ALL' || log.targetType === targetFilter
  );

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
            Security Audit Trail
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
            Admin Activity Logs
          </h1>
          <p className="text-sm text-[#5A6A62]">
            Immutable trail of account updates, category modifications,
            announcements, and settings changes.
          </p>
        </div>

        <select
          value={targetFilter}
          onChange={(e) => setTargetFilter(e.target.value)}
          className="h-10 py-2 leading-tight rounded-full border border-[#DCE5DF] bg-white px-4 text-sm font-semibold text-[#0F1412] focus:border-[#14452F] focus:outline-none"
        >
          <option value="ALL">All Target Types</option>
          <option value="USER">USER</option>
          <option value="CATEGORY">CATEGORY</option>
          <option value="NOTIFICATION">NOTIFICATION</option>
          <option value="FEEDBACK">FEEDBACK</option>
          <option value="SYSTEM">SYSTEM</option>
        </select>
      </div>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#EDF3EF] border-b border-[#DCE5DF] text-xs uppercase text-[#14452F]">
              <tr>
                <th className="py-3.5 px-5">Timestamp</th>
                <th className="py-3.5 px-5">Admin</th>
                <th className="py-3.5 px-5">Action</th>
                <th className="py-3.5 px-5">Target</th>
                <th className="py-3.5 px-5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF3EF]">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-[#F4F7F5] transition-colors">
                  <td className="py-3.5 px-5 text-xs text-[#5A6A62] whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-5 font-semibold text-[#0F1412] whitespace-nowrap">
                    {log.adminName}
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs font-bold text-[#14452F] whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="py-3.5 px-5 text-xs font-semibold text-[#5A6A62]">
                    {log.targetType}
                  </td>
                  <td className="py-3.5 px-5 text-[#4A5D52]">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </PageTransition>
  );
}
