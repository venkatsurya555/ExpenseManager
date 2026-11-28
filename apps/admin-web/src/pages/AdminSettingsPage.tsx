import { CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Admin Settings
        </h1>
        <p className="text-sm text-slate-500">
          Manage your administrator profile, role permissions overview, and
          security policies.
        </p>
      </div>

      {/* Admin Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Admin Profile
          </h2>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <CheckCircle2 className="h-4 w-4" />
              Saved &amp; Logged
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Administrator Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Admin Email
            </label>
            <input
              type="email"
              value={admin?.email ?? ''}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Update Profile
          </button>
        </div>
      </form>

      {/* Role Permissions & Security Settings */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Role Permissions &amp; Security Controls
          </h2>
        </div>

        <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600 space-y-1">
          <p className="font-semibold text-slate-900">
            Assigned Role: {admin?.role} (Server-Provisioned)
          </p>
          <p>
            Allowed: User status management, Global categories, Broadcast
            announcements, Feedback triage, Aggregated platform analytics, Audit
            logs.
          </p>
          <p>
            Restricted: Reading individual users&apos; private expense records or
            self-assigning roles.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
            <span>Enforce short admin idle session timeout</span>
            <input
              type="checkbox"
              checked={securitySettings.enforceStrongSessionTimeout}
              onChange={() =>
                toggleSecuritySetting('enforceStrongSessionTimeout')
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
            <span>Audit all default category modifications</span>
            <input
              type="checkbox"
              checked={securitySettings.auditAllCategoryChanges}
              onChange={() => toggleSecuritySetting('auditAllCategoryChanges')}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-900">Admin Session</p>
            <p className="text-xs text-slate-500">
              Sign out from the Administrator Console.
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
