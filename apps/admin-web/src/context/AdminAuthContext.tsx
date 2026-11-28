import type { UserProfile } from '@expensemanager/shared';
import { onAuthStateChanged } from 'firebase/auth';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  firebaseAdminSignIn,
  firebaseAdminSignOut,
  getFirebaseAuth,
  isFirebaseClientConfigured,
} from '../config/firebase';
import { DEMO_ADMIN } from '../data/adminDemoData';
import {
  adminApi,
  adminAuthApi,
  extractAdminApiError,
} from '../services/adminApi';

const ADMIN_STORAGE_KEY = 'em_demo_admin';

export interface AdminSecuritySettings {
  enforceStrongSessionTimeout: boolean;
  auditAllCategoryChanges: boolean;
}

interface AdminAuthContextValue {
  admin: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  securitySettings: AdminSecuritySettings;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginDemoAdmin: () => void;
  logout: () => Promise<void>;
  updateAdminName: (name: string) => Promise<void>;
  updateSecuritySettings: (next: AdminSecuritySettings) => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

function loadStoredDemoAdmin(): UserProfile | null {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    return parsed.role === 'ADMIN' ? parsed : null;
  } catch {
    return null;
  }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const isDemoMode = !isFirebaseClientConfigured();
  const [admin, setAdmin] = useState<UserProfile | null>(() =>
    isDemoMode ? loadStoredDemoAdmin() : null
  );
  const [loading, setLoading] = useState<boolean>(() => !isDemoMode);
  const [securitySettings, setSecuritySettings] =
    useState<AdminSecuritySettings>({
      enforceStrongSessionTimeout: true,
      auditAllCategoryChanges: true,
    });

  useEffect(() => {
    if (isDemoMode) return;
    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAdmin(null);
        setLoading(false);
        return;
      }
      try {
        const profile = await adminAuthApi.verifyAdminSession();
        if (profile.role !== 'ADMIN') {
          await firebaseAdminSignOut();
          setAdmin(null);
        } else {
          setAdmin(profile);
          const settingsRes = await adminApi.getSettings();
          setSecuritySettings(settingsRes.securitySettings);
        }
      } catch {
        setAdmin(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [isDemoMode]);

  const persistDemoAdmin = (next: UserProfile | null) => {
    setAdmin(next);
    if (next) {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(ADMIN_STORAGE_KEY);
    }
  };

  const login = async (email: string, password: string) => {
    if (isDemoMode) {
      if (!email.toLowerCase().includes('admin')) {
        return {
          ok: false,
          error:
            'Access Denied: Only server-provisioned administrator accounts can sign in here.',
        };
      }
      persistDemoAdmin({
        ...DEMO_ADMIN,
        email: email.toLowerCase(),
        updatedAt: new Date().toISOString(),
      });
      return { ok: true };
    }

    try {
      await firebaseAdminSignIn(email, password);
      const profile = await adminAuthApi.verifyAdminSession();
      if (profile.role !== 'ADMIN') {
        await firebaseAdminSignOut();
        return {
          ok: false,
          error:
            'Access Denied: Administrator privileges are required for this portal.',
        };
      }
      setAdmin(profile);
      return { ok: true };
    } catch (err) {
      await firebaseAdminSignOut();
      return { ok: false, error: extractAdminApiError(err) };
    }
  };

  const loginDemoAdmin = () => {
    if (!isDemoMode) return;
    persistDemoAdmin(DEMO_ADMIN);
  };

  const logout = async () => {
    if (isDemoMode) {
      persistDemoAdmin(null);
      return;
    }
    await firebaseAdminSignOut();
    setAdmin(null);
  };

  const updateAdminName = async (name: string) => {
    if (!admin) return;
    if (isDemoMode) {
      persistDemoAdmin({
        ...admin,
        name,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    const res = await adminApi.updateSettings({ name });
    setAdmin(res.admin);
    setSecuritySettings(res.securitySettings);
  };

  const updateSecuritySettings = async (next: AdminSecuritySettings) => {
    if (isDemoMode) {
      setSecuritySettings(next);
      return;
    }
    const res = await adminApi.updateSettings(next);
    setAdmin(res.admin);
    setSecuritySettings(res.securitySettings);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        loading,
        isAuthenticated: Boolean(admin && admin.role === 'ADMIN'),
        isDemoMode,
        securitySettings,
        login,
        loginDemoAdmin,
        logout,
        updateAdminName,
        updateSecuritySettings,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
