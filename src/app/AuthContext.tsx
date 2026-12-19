import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ApiError,
  api,
  errorMessage,
  getApiMode,
  setApiMode,
  setUnauthorizedHandler,
  subscribeApiMode,
  type ApiMode,
} from '../services/api.ts';
import type { LoginIn, RegisterIn, User } from '../services/types.ts';

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  /** Oturum durumu ogrenilemedi (or. sunucu kapali). Cikis yapilmis demek degildir. */
  error: string | null;
  mode: ApiMode;
  login: (input: LoginIn) => Promise<User>;
  register: (input: RegisterIn) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  switchMode: (next: ApiMode) => Promise<void>;
}

/** Yanit vermeyen sunucu acilisi bekletmesin. */
const HEALTH_TIMEOUT_MS = 3000;

/** Canli backend ayaktaysa 'live', degilse 'demo'. */
export async function detectMode(timeoutMs = HEALTH_TIMEOUT_MS): Promise<ApiMode> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<ApiMode>((resolve) => {
    timer = setTimeout(() => resolve('demo'), timeoutMs);
  });
  const probe = api.healthLive().then(
    (): ApiMode => 'live',
    (): ApiMode => 'demo',
  );
  try {
    return await Promise.race([probe, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ApiMode>(() => getApiMode());
  /** Kullanici modu elle sectiyse otomatik algilama onu ezmez. */
  const modeChosen = useRef(false);

  const refreshUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const me = await api.me();
      setUser(me);
    } catch (e: unknown) {
      setUser(null);
      if (!(e instanceof ApiError && e.status === 401)) setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = subscribeApiMode((next) => setMode(next));
    setUnauthorizedHandler(() => setUser(null));
    let cancelled = false;
    void detectMode().then((detected) => {
      if (cancelled || modeChosen.current) return;
      setApiMode(detected);
      return refreshUser();
    });
    return () => {
      cancelled = true;
      unsub();
      setUnauthorizedHandler(() => {});
    };
  }, [refreshUser]);

  const login = useCallback(async (input: LoginIn) => {
    const loggedIn = await api.login(input);
    setUser(loggedIn);
    setError(null);
    return loggedIn;
  }, []);

  const register = useCallback(async (input: RegisterIn) => {
    // /auth/register kullaniciyi olusturur ama oturum acmaz; oturum cookie'si /auth/login ile gelir.
    await api.register(input);
    const loggedIn = await api.login({ email: input.email, password: input.password });
    setUser(loggedIn);
    setError(null);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch (e: unknown) {
      // Oturum zaten dusmusse cikis tamamdir; baska hatada cookie hala gecerli olabilir.
      if (!(e instanceof ApiError && e.status === 401)) throw e;
    }
    setUser(null);
  }, []);

  const switchMode = useCallback(
    async (next: ApiMode) => {
      modeChosen.current = true;
      setApiMode(next);
      setMode(next);
      await refreshUser();
    },
    [refreshUser],
  );

  return (
    <AuthContext.Provider value={{ user, loading, error, mode, login, register, logout, refreshUser, switchMode }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth yalnizca AuthProvider icinde kullanilabilir.');
  return ctx;
}
