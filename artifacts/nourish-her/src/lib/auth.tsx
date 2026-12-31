import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch, ApiError } from '@workspace/api-client-react';
import { useI18n } from './i18n';
import type { Language, User } from './types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  refreshUser: () => Promise<User | null>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    email: string;
    password: string;
    firstName: string;
    lastName?: string;
    language?: Language;
  }) => Promise<User>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<User>) => Promise<User>;
  setLanguage: (lang: Language) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { setLanguageLocal } = useI18n();

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; user: User }>('/api/auth/me');
      setUser(res.user);
      if (res.user.language) {
        setLanguageLocal(res.user.language);
      }
      return res.user;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        return null;
      }
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [setLanguageLocal]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ success: boolean; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setUser(res.user);
      if (res.user.language) setLanguageLocal(res.user.language);
      return res.user;
    },
    [setLanguageLocal],
  );

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      firstName: string;
      lastName?: string;
      language?: Language;
    }) => {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const res = await apiFetch<{ success: boolean; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...payload, timezone }),
      });
      setUser(res.user);
      if (res.user.language) setLanguageLocal(res.user.language);
      return res.user;
    },
    [setLanguageLocal],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<User>) => {
      const res = await apiFetch<{ success: boolean; user: User }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setUser(res.user);
      if (res.user.language) setLanguageLocal(res.user.language);
      return res.user;
    },
    [setLanguageLocal],
  );

  const setLanguage = useCallback(
    async (lang: Language) => {
      setLanguageLocal(lang);
      if (user) {
        const res = await apiFetch<{ success: boolean; user: User }>('/api/auth/profile', {
          method: 'PATCH',
          body: JSON.stringify({ language: lang }),
        });
        setUser(res.user);
      }
    },
    [setLanguageLocal, user],
  );

  return (
    <AuthContext.Provider
      value={{ user, loading, refreshUser, login, register, logout, updateProfile, setLanguage }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
