import { motion } from 'framer-motion';
import { AlertTriangle, Bell, CheckCheck, Megaphone } from 'lucide-react';
import { EditorialCard, PageTransition } from '../components/ds/MotionPrimitives';
import { OrganicEmptyState } from '../components/ds/OrganicEmptyState';
import { useFinance } from '../context/FinanceContext';
import type { NotificationItem } from '../data/demoData';

export function NotificationsPage() {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useFinance();

  const renderIcon = (type: NotificationItem['type']) => {
    if (type === 'BUDGET_EXCEEDED' || type === 'BUDGET_100') {
      return (
        <div className="h-10 w-10 rounded-full bg-[#E94F37] text-white flex items-center justify-center shrink-0">
          <AlertTriangle className="h-4 w-4" />
        </div>
      );
    }
    if (type === 'BUDGET_80') {
      return (
        <div className="h-10 w-10 rounded-full bg-[#FDF3F1] text-[#E94F37] border border-[#E94F37]/30 flex items-center justify-center shrink-0">
          <AlertTriangle className="h-4 w-4" />
        </div>
      );
    }
    if (type === 'ANNOUNCEMENT') {
      return (
        <div className="h-10 w-10 rounded-full bg-[#0F1412] text-[#7ED957] flex items-center justify-center shrink-0">
          <Megaphone className="h-4 w-4" />
        </div>
      );
    }
    return (
      <div className="h-10 w-10 rounded-full bg-[#DCECE3] text-[#14452F] flex items-center justify-center shrink-0">
        <Bell className="h-4 w-4" />
      </div>
    );
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
            Alert Center
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
            Alerts &amp; Notifications
          </h1>
          <p className="text-sm text-[#627369]">
            Budget threshold warnings (80%, 100%, exceeded), monthly reminders,
            and announcements.
          </p>
        </div>

        {unreadNotificationsCount > 0 && (
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-2 rounded-full border border-[#DCE5DF] bg-white px-4 py-2 text-xs font-semibold text-[#0F1412] hover:bg-[#DCECE3]/50 transition-colors"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read ({unreadNotificationsCount})
          </motion.button>
        )}
      </div>

      <EditorialCard className="divide-y divide-[#EDF2EE] overflow-hidden">
        {notifications.length === 0 ? (
          <OrganicEmptyState
            title="All caught up"
            description="Budget warnings and announcements will appear here."
          />
        ) : (
          notifications.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              className={`p-5 flex items-start justify-between gap-4 transition-colors ${
                item.isRead ? 'bg-white' : 'bg-[#EDF6F0]'
              }`}
            >
              <div className="flex items-start gap-4">
                {renderIcon(item.type)}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold font-display text-[#0F1412]">
                      {item.title}
                    </h2>
                    {!item.isRead && (
                      <span className="h-2 w-2 rounded-full bg-[#E94F37]" />
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#4D5E54]">{item.message}</p>
                  <p className="mt-1.5 text-xs text-[#8A9990]">
                    {new Date(item.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              {!item.isRead && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(item.id)}
                  className="text-xs font-bold text-[#14452F] hover:underline shrink-0"
                >
                  Mark read
                </button>
              )}
            </motion.div>
          ))
        )}
      </EditorialCard>
    </PageTransition>
  );
}
