import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getApiMode, setApiMode, subscribeApiMode, type ApiMode } from '../services/api.ts';
import type { LoginIn, RegisterIn, User } from '../services/types.ts';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  mode: ApiMode;
  login: (input: LoginIn) => Promise<User>;
  register: (input: RegisterIn) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  switchMode: (next: ApiMode) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<ApiMode>(() => getApiMode());

  const refreshUser = useCallback(async () => {
    setLoading(true);
    try {
      const me = await api.me();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = subscribeApiMode((next) => setMode(next));
    let cancelled = false;

    async function bootstrap() {
      setLoading(true);
      try {
        await api.healthLive();
        if (!cancelled) {
          setApiMode('live');
          setMode('live');
        }
      } catch {
        if (!cancelled) {
          setApiMode('demo');
          setMode('demo');
        }
      }
      if (!cancelled) {
        await refreshUser();
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
      unsub();
    };
  }, [refreshUser]);

  const login = useCallback(async (input: LoginIn) => {
    const loggedIn = await api.login(input);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const register = useCallback(async (input: RegisterIn) => {
    // /auth/register kullaniciyi olusturur ama oturum acmaz; oturum cookie'si /auth/login ile gelir.
    await api.register(input);
    const loggedIn = await api.login({ email: input.email, password: input.password });
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const switchMode = useCallback(
    async (next: ApiMode) => {
      setApiMode(next);
      setMode(next);
      await refreshUser();
    },
    [refreshUser],
  );

  return (
    <AuthContext.Provider value={{ user, loading, mode, login, register, logout, refreshUser, switchMode }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth yalnizca AuthProvider icinde kullanilabilir.');
  return ctx;
}
