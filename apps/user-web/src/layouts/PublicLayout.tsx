import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { useAuth } from '../context/AuthContext';

export function PublicLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F5] text-[#0F1412]">
      <header className="sticky top-0 z-40 border-b border-[#DCE5DF] bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#4D5E54]">
            <a href="#features" className="hover:text-[#0F1412] transition-colors">
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#0F1412] transition-colors"
            >
              How It Works
            </a>
            <a href="#benefits" className="hover:text-[#0F1412] transition-colors">
              Benefits
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="rounded-full bg-[#0F1412] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-[#0F1412] hover:bg-[#DCECE3]/70 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-[#0F1412] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors shadow-xs"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden rounded-full p-2 text-[#0F1412] hover:bg-[#DCECE3]"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden border-t border-[#DCE5DF] bg-white px-4 py-4 space-y-3"
            >
              <a
                href="#features"
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-medium text-[#0F1412] py-1.5"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-medium text-[#0F1412] py-1.5"
              >
                How It Works
              </a>
              <a
                href="#benefits"
                onClick={() => setMobileOpen(false)}
                className="block text-sm font-medium text-[#0F1412] py-1.5"
              >
                Benefits
              </a>
              <div className="pt-2 flex flex-col gap-2 border-t border-[#E6ECE8]">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    className="rounded-full bg-[#0F1412] px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Open Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="rounded-full border border-[#DCE5DF] px-4 py-2.5 text-center text-sm font-semibold text-[#0F1412]"
                    >
                      Log in
                    </Link>
                    <Link
                      to="/register"
                      className="rounded-full bg-[#0F1412] px-4 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Create Free Account
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#0F1412] text-white border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="md:col-span-2">
              <BrandLogo inverted />
              <p className="mt-4 text-sm text-white/70 max-w-md leading-relaxed">
                Smart monthly budgeting and personal expense tracking built for
                students, employees, and working professionals.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#7ED957] mb-3">
                Explore
              </h3>
              <ul className="space-y-2 text-sm text-white/75">
                <li>
                  <a href="#features" className="hover:text-white">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-white">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#benefits" className="hover:text-white">
                    Benefits
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#7ED957] mb-3">
                Account
              </h3>
              <ul className="space-y-2 text-sm text-white/75">
                <li>
                  <Link to="/login" className="hover:text-white">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-white">
                    Register
                  </Link>
                </li>
                <li>
                  <Link to="/forgot-password" className="hover:text-white">
                    Reset Password
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
            <p>&copy; {new Date().getFullYear()} ExpenseManager. All rights reserved.</p>
            <p>Mint-Forest &amp; Obsidian Fintech System</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
