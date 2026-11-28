import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AdminLogo } from '../components/ui/AdminLogo';
import { useAdminAuth } from '../context/AdminAuthContext';

const adminNavItems = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/users', label: 'User Management', icon: Users },
  { to: '/analytics', label: 'Expense Analytics', icon: BarChart3 },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/feedback', label: 'Feedback & Support', icon: MessageSquare },
  { to: '/activity-logs', label: 'Activity Logs', icon: Activity },
  { to: '/settings', label: 'Admin Settings', icon: Settings },
];

export function AdminLayout() {
  const { admin, isDemoMode, logout } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-[#0F1412] text-white border-r border-[#1C2721]">
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#1D2822]">
        <AdminLogo inverted />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-full p-1.5 text-[#9AA9A0] hover:bg-[#1B2420] hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {isDemoMode && (
        <div className="px-4 pt-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#17221C] px-3 py-1 text-[11px] font-semibold text-[#C6D5CD] border border-[#246A45]/50">
            <ShieldCheck className="h-3.5 w-3.5 text-[#7ED957]" />
            Demo Preview Mode
          </span>
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {adminNavItems.map(({ to, label, icon: Icon }) => {
          const isActive = location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={`relative flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'text-[#0F1412] font-bold'
                  : 'text-[#B8C6BE] hover:bg-[#1A241F] hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="admin-sidebar-active-pill"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#7ED957] shadow-[0_4px_14px_-4px_rgba(126,217,87,0.55)]"
                />
              )}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-[#1D2822] p-4 bg-[#141B17]">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-9 w-9 rounded-full bg-[#14452F] border border-[#7ED957]/40 flex items-center justify-center text-sm font-bold text-[#7ED957] shrink-0">
            {admin?.name?.charAt(0).toUpperCase() ?? 'A'}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {admin?.name}
            </p>
            <p className="truncate text-xs text-[#8FA396]">{admin?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-full border border-[#26352E] px-3 py-2 text-xs font-semibold text-[#C6D5CD] hover:bg-[#1E2B24] hover:text-white transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen mint-aura-bg flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebar}
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#0F1412]/55 backdrop-blur-[2px]"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 w-64 max-w-xs h-full"
            >
              {sidebar}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/75 backdrop-blur-md border-b border-[#DCE5DF] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-full p-2 text-[#0F1412] hover:bg-[#EDF3EF]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
              Platform Operations
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#EDF3EF] border border-[#DCE5DF] px-3 py-1 text-xs font-bold text-[#14452F]">
              Role: {admin?.role}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5DF] bg-white px-4 py-1.5 text-xs font-semibold text-[#0F1412] hover:bg-[#EDF3EF] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
