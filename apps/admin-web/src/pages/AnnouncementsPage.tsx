import { CheckCircle2, Megaphone } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAdminPlatform } from '../context/AdminPlatformContext';

export function AnnouncementsPage() {
  const { announcements, publishAnnouncement } = useAdminPlatform();
  const [type, setType] = useState<'ANNOUNCEMENT' | 'MAINTENANCE'>(
    'ANNOUNCEMENT'
  );
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [publishedBanner, setPublishedBanner] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || message.trim().length < 10) {
      setError('Please enter a title and at least 10 characters for the message.');
      return;
    }
    setError('');
    await publishAnnouncement({ type, title, message });
    setTitle('');
    setMessage('');
    setPublishedBanner(true);
    setTimeout(() => setPublishedBanner(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Notifications &amp; Announcements
        </h1>
        <p className="text-sm text-slate-500">
          Publish application announcements or maintenance alerts to all users
          and inspect broadcast history.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-blue-600" />
              Create Notification
            </h2>
            {publishedBanner && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Published
              </span>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notification Type
            </label>
            <select
              value={type}
              onChange={(e) =>
                setType(e.target.value as 'ANNOUNCEMENT' | 'MAINTENANCE')
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="ANNOUNCEMENT">Product Announcement</option>
              <option value="MAINTENANCE">Maintenance Notice</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Scheduled Maintenance Window"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Message
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the message users will see..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Publish Notification
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Notification History
          </h2>
          <div className="divide-y divide-slate-100">
            {announcements.map((item) => (
              <div key={item.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status={item.type} />
                  <span className="text-xs text-slate-400">
                    {new Date(item.publishedAt).toLocaleDateString()} • By{' '}
                    {item.publishedBy}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600">{item.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
