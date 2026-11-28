import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { brandEase } from '../../components/ds/MotionPrimitives';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login, loginDemoUser, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      await login(values.email, values.password);
      navigate(from, { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed');
    }
  };

  const handleDemoLogin = () => {
    loginDemoUser();
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen mint-aura-bg grid grid-cols-1 lg:grid-cols-12">
      {/* Left Forest Emerald Editorial Panel */}
      <div className="hidden lg:flex lg:col-span-5 emerald-stripes-bg text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
        <div className="relative z-10">
          <BrandLogo inverted />
        </div>
        <div className="relative z-10 space-y-6">
          <span className="inline-block rounded-full bg-[#7ED957] px-3.5 py-1 text-xs font-bold text-[#0F1412]">
            Personal Budget Discipline
          </span>
          <h2 className="text-3xl font-extrabold font-display leading-snug">
            Every rupee tracked is a decision made with confidence.
          </h2>
          <div className="space-y-3 text-sm text-white/85">
            <p className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#7ED957]" />
              Animated split budget bars &amp; smart threshold alerts
            </p>
            <p className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#7ED957]" />
              Category insights &amp; CSV/PDF exports
            </p>
          </div>
        </div>
        <p className="relative z-10 text-xs text-white/60">
          ExpenseManager • Mint-Forest &amp; Obsidian Edition
        </p>
      </div>

      {/* Right Sign-In Form */}
      <div className="lg:col-span-7 flex flex-col justify-center py-12 px-4 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: brandEase }}
          className="mx-auto w-full max-w-md"
        >
          <div className="lg:hidden mb-8 text-center">
            <BrandLogo />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412]">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-[#627369]">
            New to ExpenseManager?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#14452F] underline decoration-[#7ED957] decoration-2"
            >
              Create an account
            </Link>
          </p>

          <div className="mt-8 rounded-3xl bg-white border border-[#DCE5DF] p-6 sm:p-8 shadow-sm">
            {authError && (
              <div className="mb-4 rounded-2xl bg-[#FDF3F1] border border-[#E94F37]/40 p-3 flex items-start gap-2 text-xs text-[#C93B25]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  {...register('email')}
                  className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20 transition-all"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-[#E94F37]">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369]">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#14452F] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  placeholder="••••••••"
                  {...register('password')}
                  className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20 transition-all"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-[#E94F37]">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-full bg-[#0F1412] py-3 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors disabled:opacity-60"
              >
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </motion.button>
            </form>

            {isDemoMode && (
              <div className="mt-6 pt-6 border-t border-[#E6ECE8]">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={handleDemoLogin}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#7ED957] py-3 text-sm font-bold text-[#0F1412] hover:bg-[#6EC948] transition-colors shadow-xs"
                >
                  <Sparkles className="h-4 w-4" />
                  Continue with Demo Account
                </motion.button>
                <p className="mt-2.5 text-center text-[11px] text-[#627369]">
                  Demo preview active because Firebase keys are not configured in{' '}
                  <code>apps/user-web/.env</code>.
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
