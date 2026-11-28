import { FEEDBACK_STATUSES, type FeedbackStatus } from '@expensemanager/shared';
import { useState } from 'react';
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Feedback &amp; Support
          </h1>
          <p className="text-sm text-slate-500">
            Review user feedback, bug reports, and support requests and update
            ticket status.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | FeedbackStatus)
          }
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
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
          const noteValue =
            notesDraft[item.id] ?? item.adminNote ?? '';
          return (
            <div
              key={item.id}
              className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {item.type}
                  </span>
                  <h2 className="text-base font-semibold text-slate-900">
                    {item.subject}
                  </h2>
                </div>
                <StatusBadge status={item.status} />
              </div>

              <p className="text-sm text-slate-600">{item.message}</p>
              <p className="text-xs text-slate-400">
                Submitted by {item.userName} ({item.userEmail}) on{' '}
                {new Date(item.createdAt).toLocaleDateString()}
              </p>

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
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
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
                <select
                  value={item.status}
                  onChange={(e) =>
                    updateFeedbackItem(item.id, {
                      status: e.target.value as FeedbackStatus,
                      adminNote: noteValue,
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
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
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600"
                >
                  Save Note
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
