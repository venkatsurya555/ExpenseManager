import {
  SUPPORTED_CURRENCIES,
  profileUpdateSchema,
  type ProfileUpdateInput,
} from '@expensemanager/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { CheckCircle2, KeyRound, LogOut, User } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { EditorialCard, PageTransition } from '../components/ds/MotionPrimitives';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user, updateProfile, sendPasswordReset, logout } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const [passwordEmailSent, setPasswordEmailSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: user?.name ?? '',
      preferredCurrency: user?.preferredCurrency ?? 'INR',
      monthlyReminderEnabled: user?.monthlyReminderEnabled ?? true,
    },
  });

  const onSubmit = async (data: ProfileUpdateInput) => {
    await updateProfile(data);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    await sendPasswordReset(user.email);
    setPasswordEmailSent(true);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <PageTransition className="space-y-6 max-w-3xl">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
          Account Preferences
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-[#627369]">
          Manage your personal details, currency preference, monthly reminders,
          and account security.
        </p>
      </div>

      <EditorialCard className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="flex items-center justify-between border-b border-[#EDF2EE] pb-4">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-full bg-[#0F1412] text-[#7ED957] flex items-center justify-center">
                <User className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-bold font-display text-[#0F1412]">
                  {user?.name}
                </p>
                <p className="text-xs text-[#627369]">{user?.email}</p>
              </div>
            </div>
            {saved && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#14452F] bg-[#DCECE3] px-3 py-1 rounded-full"
              >
                <CheckCircle2 className="h-4 w-4" />
                Saved
              </motion.span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                {...register('name')}
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-[#E94F37]">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email ?? ''}
                disabled
                className="w-full rounded-2xl border border-[#E6ECE8] bg-[#EDF2EE] px-3.5 py-2.5 text-sm text-[#627369]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
              Preferred Currency
            </label>
            <select
              {...register('preferredCurrency')}
              className="w-full sm:w-72 rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:outline-none"
            >
              {SUPPORTED_CURRENCIES.map((curr) => (
                <option key={curr.code} value={curr.code}>
                  {curr.symbol} {curr.code} — {curr.name}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-3 text-sm text-[#0F1412] cursor-pointer">
            <input
              type="checkbox"
              {...register('monthlyReminderEnabled')}
              className="h-4 w-4 rounded border-[#DCE5DF] accent-[#14452F]"
            />
            <span>Receive monthly budget reminder notifications</span>
          </label>

          <div className="flex justify-end">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              className="rounded-full bg-[#0F1412] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors"
            >
              Save Profile Changes
            </motion.button>
          </div>
        </form>
      </EditorialCard>

      {/* Security & Session */}
      <EditorialCard className="p-6 space-y-4">
        <h2 className="text-base font-bold font-display text-[#0F1412]">
          Security &amp; Session
        </h2>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EDF2EE] pb-4">
          <div>
            <p className="text-sm font-semibold text-[#0F1412]">
              Password Management
            </p>
            <p className="text-xs text-[#627369]">
              Send a secure password reset link via Firebase Authentication.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePasswordReset}
            className="inline-flex items-center gap-2 rounded-full border border-[#DCE5DF] bg-[#F4F7F5] px-4 py-2 text-xs font-semibold text-[#0F1412] hover:bg-[#DCECE3]"
          >
            <KeyRound className="h-4 w-4" />
            {passwordEmailSent ? 'Reset Email Triggered' : 'Send Password Reset'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0F1412]">Sign Out</p>
            <p className="text-xs text-[#627369]">
              End your current browser session.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full bg-[#FDF3F1] border border-[#E94F37]/30 px-4 py-2 text-xs font-bold text-[#E94F37] hover:bg-[#FCE9E5]"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </EditorialCard>
    </PageTransition>
  );
}
