import { motion } from 'framer-motion';
import { CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminCard, PageTransition } from '../components/ds/MotionPrimitives';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useAdminPlatform } from '../context/AdminPlatformContext';

export function AdminSettingsPage() {
  const {
    admin,
    securitySettings,
    updateAdminName,
    updateSecuritySettings,
    logout,
  } = useAdminAuth();
  const { recordSettingsChange } = useAdminPlatform();
  const navigate = useNavigate();

  const [name, setName] = useState(admin?.name ?? '');
  const [saved, setSaved] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    await updateAdminName(name.trim());
    recordSettingsChange(`Updated admin display name to "${name.trim()}".`);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const toggleSecuritySetting = async (key: keyof typeof securitySettings) => {
    const next = { ...securitySettings, [key]: !securitySettings[key] };
    await updateSecuritySettings(next);
    recordSettingsChange(
      `Toggled security policy "${key}" to ${String(next[key])}.`
    );
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <PageTransition className="space-y-6 max-w-3xl">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
          System Governance
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
          Admin Settings
        </h1>
        <p className="text-sm text-[#5A6A62]">
          Manage your administrator profile, role permissions, and security
          policies.
        </p>
      </div>

      {/* Admin Profile */}
      <AdminCard className="p-6">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#EDF3EF] pb-4">
            <h2 className="text-base font-bold font-display text-[#0F1412]">
              Admin Profile
            </h2>
            {saved && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#14452F] bg-[#E5F7DC] px-3 py-1 rounded-full"
              >
                <CheckCircle2 className="h-4 w-4" />
                Saved &amp; Logged
              </motion.span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6A62] mb-1.5">
                Administrator Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-4 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6A62] mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                value={admin?.email ?? ''}
                disabled
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#EDF3EF]/70 px-4 py-2.5 text-sm text-[#5A6A62]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-full bg-[#0F1412] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E2B24] transition-colors"
            >
              Update Profile
            </button>
          </div>
        </form>
      </AdminCard>

      {/* Role Permissions & Security Controls */}
      <AdminCard className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#14452F]" />
          <h2 className="text-base font-bold font-display text-[#0F1412]">
            Role Permissions &amp; Security Controls
          </h2>
        </div>

        <div className="rounded-2xl bg-[#EDF5F0] border border-[#CFE0D6] p-4 text-xs text-[#14452F] space-y-1">
          <p className="font-bold text-[#0F1412]">
            Assigned Role: {admin?.role} (Server-Provisioned)
          </p>
          <p>
            Allowed: User status governance, Global categories, Broadcast
            announcements, Feedback triage, Aggregated platform analytics, Audit
            logs.
          </p>
          <p>
            Restricted: Browsing individual users&apos; private transaction items
            or self-assigning roles.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center justify-between text-sm text-[#0F1412] cursor-pointer">
            <span>Enforce short admin idle session timeout</span>
            <input
              type="checkbox"
              checked={securitySettings.enforceStrongSessionTimeout}
              onChange={() =>
                toggleSecuritySetting('enforceStrongSessionTimeout')
              }
              className="h-4 w-4 rounded border-[#DCE5DF] accent-[#14452F]"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-[#0F1412] cursor-pointer">
            <span>Audit all default category modifications</span>
            <input
              type="checkbox"
              checked={securitySettings.auditAllCategoryChanges}
              onChange={() => toggleSecuritySetting('auditAllCategoryChanges')}
              className="h-4 w-4 rounded border-[#DCE5DF] accent-[#14452F]"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-[#EDF3EF] flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-[#0F1412]">Admin Session</p>
            <p className="text-xs text-[#5A6A62]">
              Sign out from the Administrator Console.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full bg-[#FDF0ED] border border-[#E94F37]/30 px-4 py-2 text-xs font-bold text-[#E94F37] hover:bg-[#FCE9E5]"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </AdminCard>
    </PageTransition>
  );
}
