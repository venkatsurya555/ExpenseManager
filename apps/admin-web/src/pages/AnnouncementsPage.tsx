import { motion } from 'framer-motion';
import { CheckCircle2, Megaphone } from 'lucide-react';
import { useState } from 'react';
import { AdminCard, PageTransition } from '../components/ds/MotionPrimitives';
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
    <PageTransition className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
          Platform Broadcasts
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
          Notifications &amp; Announcements
        </h1>
        <p className="text-sm text-[#5A6A62]">
          Publish application announcements or maintenance notices and review
          broadcast history.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AdminCard className="lg:col-span-5 p-6 h-fit">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-[#0F1412] flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-[#14452F]" />
                Create Notification
              </h2>
              {publishedBanner && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#14452F] bg-[#E5F7DC] px-3 py-1 rounded-full"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Published
                </motion.span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6A62] mb-1.5">
                Notification Type
              </label>
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as 'ANNOUNCEMENT' | 'MAINTENANCE')
                }
                className="w-full h-10 py-2 leading-tight rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-4 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
              >
                <option value="ANNOUNCEMENT">Product Announcement</option>
                <option value="MAINTENANCE">Maintenance Notice</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6A62] mb-1.5">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Scheduled Maintenance Window"
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-4 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6A62] mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write the message users will see..."
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-4 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-[#E94F37]">{error}</p>}

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="w-full rounded-full bg-[#0F1412] py-2.5 text-sm font-semibold text-white hover:bg-[#1E2B24] transition-colors"
            >
              Publish Notification
            </motion.button>
          </form>
        </AdminCard>

        <AdminCard className="lg:col-span-7 p-6">
          <h2 className="text-base font-bold font-display text-[#0F1412] mb-4">
            Notification History
          </h2>
          <div className="divide-y divide-[#EDF3EF]">
            {announcements.map((item) => (
              <div key={item.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status={item.type} />
                  <span className="text-xs text-[#6E7C74]">
                    {new Date(item.publishedAt).toLocaleDateString()} • By{' '}
                    {item.publishedBy}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#0F1412]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#5A6A62]">{item.message}</p>
              </div>
            ))}
          </div>
        </AdminCard>
      </div>
    </PageTransition>
  );
}
