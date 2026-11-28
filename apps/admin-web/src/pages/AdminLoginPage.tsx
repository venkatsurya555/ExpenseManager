import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Lock, ShieldAlert, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { brandEase } from '../components/ds/MotionPrimitives';
import { AdminLogo } from '../components/ui/AdminLogo';
import { useAdminAuth } from '../context/AdminAuthContext';

const adminLoginSchema = z.object({
  email: z.string().email('Enter a valid administrator email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type AdminLoginForm = z.infer<typeof adminLoginSchema>;

export function AdminLoginPage() {
  const { login, loginDemoAdmin, isDemoMode } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/overview';
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginForm>({
    resolver: zodResolver(adminLoginSchema),
  });

  const onSubmit = async (values: AdminLoginForm) => {
    setAuthError(null);
    const result = await login(values.email, values.password);
    if (!result.ok) {
      setAuthError(result.error ?? 'Unauthorized');
      return;
    }
    navigate(from, { replace: true });
  };

  const handleDemoAdmin = () => {
    loginDemoAdmin();
    navigate('/overview', { replace: true });
  };

  return (
    <div className="min-h-screen emerald-stripes-bg relative flex flex-col justify-center py-12 px-4 sm:px-6 overflow-hidden">
      <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md text-center">
        <AdminLogo inverted />
        <h1 className="mt-6 text-2xl sm:text-3xl font-extrabold font-display text-white tracking-tight">
          Administrator Sign In
        </h1>
        <p className="mt-2 text-sm text-[#CDE0D5]">
          Restricted portal. Admin privileges are provisioned server-side only.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: brandEase }}
        className="relative z-10 mt-8 sm:mx-auto sm:w-full sm:max-w-md"
      >
        <div className="rounded-3xl bg-white border border-[#DCE5DF] p-6 sm:p-8 shadow-2xl">
          {authError && (
            <div className="mb-4 rounded-2xl bg-[#FDF0ED] border border-[#E94F37]/40 p-3 flex items-start gap-2.5 text-xs text-[#C93B25]">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6A62] mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                placeholder="admin@expensemanager.app"
                {...register('email')}
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-4 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7ED957]/40"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#E94F37]">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6A62] mb-1.5">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                {...register('password')}
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-4 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7ED957]/40"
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
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0F1412] py-3 text-sm font-semibold text-white hover:bg-[#1D2823] transition-colors"
            >
              <Lock className="h-4 w-4 text-[#7ED957]" />
              Sign In to Admin Console
            </motion.button>
          </form>

          {isDemoMode && (
            <div className="mt-6 pt-6 border-t border-[#EDF3EF]">
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleDemoAdmin}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#7ED957] py-3 text-sm font-bold text-[#0F1412] hover:bg-[#6EC948] transition-colors shadow-xs"
              >
                <Sparkles className="h-4 w-4" />
                Continue with Demo Admin
              </motion.button>
              <p className="mt-2.5 text-center text-[11px] text-[#5A6A62]">
                Demo preview active because Firebase keys are not configured in{' '}
                <code>apps/admin-web/.env</code>.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
