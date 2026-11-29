import type { ProfileUpdateInput, UserProfile } from '@expensemanager/shared';
import { onAuthStateChanged } from 'firebase/auth';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  firebaseRegister,
  firebaseSendPasswordReset,
  firebaseSignIn,
  firebaseSignOut,
  getFirebaseAuth,
  isFirebaseClientConfigured,
} from '../config/firebase';
import { DEMO_USER } from '../data/demoData';
import { authApi, extractApiError, userApi } from '../services/userApi';

const AUTH_STORAGE_KEY = 'em_demo_user';
const DEMO_ACCOUNTS_STORAGE_KEY = 'em_demo_accounts_v1';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    preferredCurrency: UserProfile['preferredCurrency'];
  }) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  loginDemoUser: () => void;
  logout: () => Promise<void>;
  updateProfile: (data: ProfileUpdateInput) => Promise<void>;
  markOnboardingCompleted: (
    updatedUser?: UserProfile,
    monthlySpendingLimit?: number
  ) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredDemoUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function loadDemoAccounts(): Record<string, UserProfile> {
  try {
    const raw = localStorage.getItem(DEMO_ACCOUNTS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UserProfile>) : {};
  } catch {
    return {};
  }
}

function saveDemoAccount(profile: UserProfile) {
  const accounts = loadDemoAccounts();
  accounts[profile.email.toLowerCase()] = profile;
  localStorage.setItem(DEMO_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const isDemoMode = !isFirebaseClientConfigured();
  const [user, setUser] = useState<UserProfile | null>(() =>
    isDemoMode ? loadStoredDemoUser() : null
  );
  const [loading, setLoading] = useState<boolean>(() => !isDemoMode);

  useEffect(() => {
    if (isDemoMode) return;
    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const profile = await authApi.verifySession();
        setUser(profile);
      } catch {
        // Might be mid-registration before /auth/register completes
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [isDemoMode]);

  const persistDemoUser = (next: UserProfile | null) => {
    setUser(next);
    if (next) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      saveDemoAccount(next);
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const login = async (email: string, password: string) => {
    if (isDemoMode) {
      const normalizedEmail = email.toLowerCase().trim();
      const accounts = loadDemoAccounts();
      const existing = accounts[normalizedEmail];
      if (existing) {
        persistDemoUser({
          ...existing,
          updatedAt: new Date().toISOString(),
        });
        return;
      }
      const nowIso = new Date().toISOString();
      persistDemoUser({
        ...DEMO_USER,
        id:
          normalizedEmail === DEMO_USER.email
            ? DEMO_USER.id
            : `user-${normalizedEmail.replace(/[^a-z0-9]/g, '-')}`,
        email: normalizedEmail,
        name:
          normalizedEmail === DEMO_USER.email
            ? DEMO_USER.name
            : normalizedEmail.split('@')[0] || 'User',
        onboardingCompleted: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      return;
    }

    try {
      await firebaseSignIn(email, password);
      const profile = await authApi.verifySession();
      setUser(profile);
    } catch (err) {
      await firebaseSignOut();
      throw new Error(extractApiError(err));
    }
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    preferredCurrency: UserProfile['preferredCurrency'];
  }) => {
    if (isDemoMode) {
      const nowIso = new Date().toISOString();
      persistDemoUser({
        ...DEMO_USER,
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: payload.name,
        email: payload.email.toLowerCase().trim(),
        preferredCurrency: payload.preferredCurrency,
        onboardingCompleted: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      return;
    }

    try {
      await firebaseRegister(payload.name, payload.email, payload.password);
      const profile = await authApi.registerProfile(
        payload.name,
        payload.preferredCurrency
      );
      setUser(profile);
    } catch (err) {
      throw new Error(extractApiError(err));
    }
  };

  const sendPasswordReset = async (email: string) => {
    if (isDemoMode) return;
    await firebaseSendPasswordReset(email);
  };

  const loginDemoUser = () => {
    if (!isDemoMode) return;
    const accounts = loadDemoAccounts();
    const existing = accounts[DEMO_USER.email];
    persistDemoUser(
      existing ?? {
        ...DEMO_USER,
        onboardingCompleted: false,
      }
    );
  };

  const logout = async () => {
    if (isDemoMode) {
      persistDemoUser(null);
      return;
    }
    await firebaseSignOut();
    setUser(null);
  };

  const updateProfile = async (data: ProfileUpdateInput) => {
    if (!user) return;
    if (isDemoMode) {
      persistDemoUser({
        ...user,
        name: data.name,
        preferredCurrency: data.preferredCurrency,
        monthlyReminderEnabled:
          data.monthlyReminderEnabled ?? user.monthlyReminderEnabled,
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    const updated = await userApi.updateProfile(data);
    setUser(updated);
  };

  const markOnboardingCompleted = (
    updatedUser?: UserProfile,
    monthlySpendingLimit?: number
  ) => {
    if (isDemoMode) {
      if (!user) return;
      persistDemoUser({
        ...user,
        ...updatedUser,
        onboardingCompleted: true,
        ...(typeof monthlySpendingLimit === 'number'
          ? { monthlySpendingLimit }
          : {}),
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    if (updatedUser) {
      setUser({
        ...updatedUser,
        onboardingCompleted: true,
        ...(typeof monthlySpendingLimit === 'number'
          ? { monthlySpendingLimit }
          : {}),
      });
    } else {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              onboardingCompleted: true,
              ...(typeof monthlySpendingLimit === 'number'
                ? { monthlySpendingLimit }
                : {}),
            }
          : prev
      );
    }
  };

  const refreshUser = async () => {
    if (isDemoMode) {
      setUser(loadStoredDemoUser());
      return;
    }
    const profile = await userApi.getProfile();
    setUser(profile);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isDemoMode,
        login,
        register,
        sendPasswordReset,
        loginDemoUser,
        logout,
        updateProfile,
        markOnboardingCompleted,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
