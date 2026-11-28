import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, ShieldAlert, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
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
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <AdminLogo inverted />
        <h1 className="mt-6 text-2xl font-bold text-white">
          Administrator Sign In
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Restricted portal. Admin privileges are provisioned server-side only.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xl">
          {authError && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2.5 text-xs text-red-700">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Admin Email
              </label>
              <input
                type="email"
                placeholder="admin@expensemanager.app"
                {...register('email')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                {...register('password')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 transition-colors"
            >
              <Lock className="h-4 w-4" />
              Sign In to Admin Console
            </button>
          </form>

          {isDemoMode && (
            <div className="mt-6 pt-6 border-t border-slate-200">
              <button
                type="button"
                onClick={handleDemoAdmin}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-50 border border-blue-200 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
              >
                <Sparkles className="h-4 w-4" />
                Continue with Demo Admin
              </button>
              <p className="mt-2 text-center text-[11px] text-slate-500">
                Demo preview active because Firebase keys are not configured in{' '}
                <code>apps/admin-web/.env</code>.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
