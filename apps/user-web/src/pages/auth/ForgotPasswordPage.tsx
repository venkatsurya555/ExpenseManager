import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { brandEase } from '../../components/ds/MotionPrimitives';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

type ForgotFormValues = z.infer<typeof forgotSchema>;

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (values: ForgotFormValues) => {
    setErrorMsg(null);
    try {
      await sendPasswordReset(values.email);
      setSubmittedEmail(values.email);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to send reset email'
      );
    }
  };

  return (
    <div className="min-h-screen mint-aura-bg flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <BrandLogo />
        <h1 className="mt-6 text-2xl font-extrabold font-display text-[#0F1412]">
          Reset your password
        </h1>
        <p className="mt-2 text-sm text-[#627369]">
          Enter your registered email and we will send a password reset link.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: brandEase }}
        className="mt-8 sm:mx-auto sm:w-full sm:max-w-md"
      >
        <div className="rounded-3xl bg-white border border-[#DCE5DF] p-6 sm:p-8 shadow-sm">
          {submittedEmail ? (
            <div className="text-center space-y-4">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-[#DCECE3] text-[#14452F] flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold font-display text-[#0F1412]">
                Reset email sent
              </h2>
              <p className="text-sm text-[#627369]">
                Check your inbox at{' '}
                <span className="font-semibold text-[#0F1412]">
                  {submittedEmail}
                </span>{' '}
                to complete your password reset.
              </p>
              <Link
                to="/login"
                className="inline-block w-full rounded-full bg-[#0F1412] py-3 text-sm font-semibold text-white hover:bg-[#14452F]"
              >
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {errorMsg && (
                <div className="rounded-2xl bg-[#FDF3F1] border border-[#E94F37]/40 p-3 flex items-start gap-2 text-xs text-[#C93B25]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  {...register('email')}
                  className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14452F]/20"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-[#E94F37]">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-full bg-[#0F1412] py-3 text-sm font-semibold text-white hover:bg-[#14452F] disabled:opacity-60"
              >
                {isSubmitting ? 'Sending...' : 'Send Reset Link'}
              </button>

              <p className="text-center text-xs text-[#627369] pt-2">
                Remembered your password?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-[#14452F] hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
