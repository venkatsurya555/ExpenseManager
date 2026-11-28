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
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const login = async (email: string, password: string) => {
    if (isDemoMode) {
      persistDemoUser({
        ...DEMO_USER,
        email: email.toLowerCase(),
        name:
          email.toLowerCase() === DEMO_USER.email
            ? DEMO_USER.name
            : email.split('@')[0] || 'User',
        updatedAt: new Date().toISOString(),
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
        id: `user-${Date.now()}`,
        name: payload.name,
        email: payload.email.toLowerCase(),
        preferredCurrency: payload.preferredCurrency,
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
    persistDemoUser(DEMO_USER);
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
