import {
  SUPPORTED_CURRENCIES,
  profileUpdateSchema,
  type ProfileUpdateInput,
} from '@expensemanager/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, KeyRound, LogOut, User } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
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
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-500">
          Manage your personal details, currency preference, reminders, and
          account security.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-slate-900 text-white flex items-center justify-center">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <CheckCircle2 className="h-4 w-4" />
              Saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              {...register('name')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={user?.email ?? ''}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Preferred Currency
          </label>
          <select
            {...register('preferredCurrency')}
            className="w-full sm:w-72 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
          >
            {SUPPORTED_CURRENCIES.map((curr) => (
              <option key={curr.code} value={curr.code}>
                {curr.symbol} {curr.code} — {curr.name}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            {...register('monthlyReminderEnabled')}
            className="h-4 w-4 rounded border-slate-300 text-blue-600"
          />
          <span>Receive monthly budget reminder notifications</span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Save Profile Changes
          </button>
        </div>
      </form>

      {/* Password & Session Management */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Security &amp; Session
        </h2>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-sm font-medium text-slate-900">
              Password Management
            </p>
            <p className="text-xs text-slate-500">
              Send a secure password reset link via Firebase Authentication.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePasswordReset}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <KeyRound className="h-4 w-4" />
            {passwordEmailSent ? 'Reset Email Triggered' : 'Send Password Reset'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-900">Sign Out</p>
            <p className="text-xs text-slate-500">
              End your current browser session.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
