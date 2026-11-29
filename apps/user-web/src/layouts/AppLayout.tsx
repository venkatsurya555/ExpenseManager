import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  CandlestickChart,
  Coins,
  ExternalLink,
  Gem,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { ExpenseFormModal } from '../components/ui/ExpenseFormModal';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';

const DIGIGOLD_SIP_URL = 'https://www.digigold.com/sip';

type SidebarNavItem =
  | { to: string; label: string; icon: typeof Home; external?: false }
  | { href: string; label: string; icon: typeof Home; external: true };

const navItems: SidebarNavItem[] = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/expenses', label: 'Transactions', icon: Receipt },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/savings', label: 'Savings', icon: Coins },
  { to: '/gold-silver', label: 'Gold & Silver', icon: Gem },
  { to: '/stocks', label: 'Stocks', icon: CandlestickChart },
  { href: DIGIGOLD_SIP_URL, label: 'SIP', icon: Repeat, external: true },
  { to: '/profile', label: 'Profile', icon: User },
];

const utilityNavItems = [
  { to: '/notifications', label: 'Alerts', icon: Bell },
  { to: '/support', label: 'Support', icon: HelpCircle },
];

export function AppLayout() {
  const { user, isDemoMode, logout } = useAuth();
  const { unreadNotificationsCount } = useFinance();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F1412] text-white">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <BrandLogo to="/dashboard" inverted />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-xl p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {isDemoMode && (
        <div className="px-4 pt-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14452F] px-3 py-1 text-[11px] font-semibold text-[#DCECE3] border border-[#7ED957]/30">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7ED957] animate-pulse" />
            Demo Preview Mode
          </span>
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          if (item.external) {
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSidebarOpen(false)}
                className="relative flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium text-white/75 hover:bg-white/8 hover:text-white transition-colors"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-[#7ED957]" />
                  {item.label}
                </span>
                <ExternalLink className="h-3.5 w-3.5 text-white/50" />
              </a>
            );
          }

          const { to, label, icon: Icon } = item;
          const isActive = location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={`relative flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'text-[#0F1412] font-semibold'
                  : 'text-white/75 hover:bg-white/8 hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="user-sidebar-active-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-[#7ED957] shadow-xs"
                />
              )}
              <span className="relative z-10 flex items-center gap-3">
                <Icon className="h-4 w-4" />
                {label}
              </span>
            </NavLink>
          );
        })}

        <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
          {utilityNavItems.map(({ to, label, icon: Icon }) => {
            const isActive = location.pathname === to;
            return (
              <NavLink
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`relative flex items-center justify-between rounded-2xl px-3.5 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'text-[#0F1412] font-semibold bg-[#7ED957]'
                    : 'text-white/60 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </span>
                {to === '/notifications' && unreadNotificationsCount > 0 && (
                  <span className="rounded-full bg-[#E94F37] px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadNotificationsCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-white/10 p-4 bg-white/5">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-9 w-9 rounded-full bg-[#14452F] border border-[#7ED957]/40 flex items-center justify-center text-sm font-bold text-[#7ED957] shrink-0">
            {user?.name?.charAt(0).toUpperCase() ?? 'U'}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {user?.name}
            </p>
            <p className="truncate text-xs text-white/60">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-full border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen mint-aura-bg flex pb-24 lg:pb-0">
      {/* Desktop Obsidian Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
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
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/70 backdrop-blur-md border-b border-[#DCE5DF] px-4 sm:px-6 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-full h-9 w-9 bg-[#0F1412] text-white flex items-center justify-center"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <p className="text-sm font-medium text-[#627369] hidden sm:block">
              Welcome back,{' '}
              <span className="text-[#0F1412] font-bold font-display">
                {user?.name}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative rounded-full border border-[#DCE5DF] bg-white p-2.5 text-[#0F1412] hover:bg-[#EDF4F0] transition-colors shadow-2xs"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full bg-[#E94F37] px-1 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadNotificationsCount}
                </span>
              )}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1412] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4 text-[#7ED957]" />
              <span>Add Expense</span>
            </motion.button>
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-x-hidden p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Floating Obsidian Pill Bottom Dock on Mobile (matches Reference Image 1!) */}
      <div className="lg:hidden fixed bottom-4 inset-x-4 z-40 flex justify-center print:hidden pointer-events-none">
        <nav
          aria-label="Mobile bottom navigation"
          className="pointer-events-auto flex items-center gap-2 rounded-full bg-[#0F1412] px-4 py-2.5 shadow-2xl border border-white/10"
        >
          {[
            { to: '/dashboard', label: 'Home', icon: Home },
            { to: '/expenses', label: 'Transactions', icon: Receipt },
          ].map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <NavLink
                key={to}
                to={to}
                aria-label={label}
                className={`p-2.5 rounded-full transition-colors ${
                  active ? 'text-[#7ED957] bg-white/10' : 'text-white/60'
                }`}
              >
                <Icon className="h-5 w-5" />
              </NavLink>
            );
          })}

          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="mx-1 h-10 w-10 rounded-full bg-[#7ED957] text-[#0F1412] flex items-center justify-center shadow-md"
            aria-label="Quick add expense"
          >
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </motion.button>

          {[
            { to: '/budgets', label: 'Budgets', icon: PiggyBank },
            { to: '/gold-silver', label: 'Gold & Silver', icon: Gem },
            { to: '/savings', label: 'Savings', icon: Coins },
          ].map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <NavLink
                key={to}
                to={to}
                aria-label={label}
                className={`p-2.5 rounded-full transition-colors ${
                  active ? 'text-[#7ED957] bg-white/10' : 'text-white/60'
                }`}
              >
                <Icon className="h-5 w-5" />
              </NavLink>
            );
          })}
        </nav>
      </div>

      <ExpenseFormModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </div>
  );
}
