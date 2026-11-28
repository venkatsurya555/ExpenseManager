import { FEEDBACK_STATUSES, type FeedbackStatus } from '@expensemanager/shared';
import { useState } from 'react';
import { AdminCard, PageTransition } from '../components/ds/MotionPrimitives';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAdminPlatform } from '../context/AdminPlatformContext';

export function FeedbackSupportPage() {
  const { feedbackItems, updateFeedbackItem } = useAdminPlatform();
  const [statusFilter, setStatusFilter] = useState<'ALL' | FeedbackStatus>('ALL');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const filtered = feedbackItems.filter(
    (item) => statusFilter === 'ALL' || item.status === statusFilter
  );

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
            Support Queue
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
            Feedback &amp; Support
          </h1>
          <p className="text-sm text-[#5A6A62]">
            Review user feedback, bug reports, and support requests and update
            ticket status.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | FeedbackStatus)
          }
          className="h-10 py-2 leading-tight rounded-full border border-[#DCE5DF] bg-white px-4 text-sm font-semibold text-[#0F1412] focus:border-[#14452F] focus:outline-none"
        >
          <option value="ALL">All Ticket Statuses</option>
          {FEEDBACK_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-4">
        {filtered.map((item) => {
          const noteValue = notesDraft[item.id] ?? item.adminNote ?? '';
          return (
            <AdminCard key={item.id} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-[#EDF3EF] border border-[#DCE5DF] px-2.5 py-0.5 text-xs font-bold text-[#14452F]">
                    {item.type}
                  </span>
                  <h2 className="text-base font-bold font-display text-[#0F1412]">
                    {item.subject}
                  </h2>
                </div>
                <StatusBadge status={item.status} />
              </div>

              <p className="text-sm text-[#4A5D52]">{item.message}</p>
              <p className="text-xs text-[#6E7C74]">
                Submitted by {item.userName}
                {item.userEmail ? ` (${item.userEmail})` : ''} on{' '}
                {new Date(item.createdAt).toLocaleDateString()}
              </p>

              <div className="pt-3 border-t border-[#EDF3EF] flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={noteValue}
                  onChange={(e) =>
                    setNotesDraft((prev) => ({
                      ...prev,
                      [item.id]: e.target.value,
                    }))
                  }
                  placeholder="Optional admin response / internal note..."
                  className="flex-1 h-10 rounded-full border border-[#DCE5DF] bg-[#F4F7F5] px-4 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
                />
                <select
                  value={item.status}
                  onChange={(e) =>
                    updateFeedbackItem(item.id, {
                      status: e.target.value as FeedbackStatus,
                      adminNote: noteValue,
                    })
                  }
                  className="h-10 py-0 rounded-full border border-[#DCE5DF] bg-[#F4F7F5] px-4 text-sm font-semibold text-[#0F1412]"
                >
                  {FEEDBACK_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    updateFeedbackItem(item.id, {
                      status: item.status,
                      adminNote: noteValue,
                    })
                  }
                  className="h-10 rounded-full bg-[#0F1412] px-5 text-xs font-semibold text-white hover:bg-[#1E2B24] transition-colors"
                >
                  Save Note
                </button>
              </div>
            </AdminCard>
          );
        })}
      </div>
    </PageTransition>
  );
}
