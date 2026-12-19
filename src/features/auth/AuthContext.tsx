import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, errorMessage, setUnauthorizedHandler } from '../../services/api.ts';
import type { LoginIn, User } from '../../services/types.ts';
import * as waste from '../../services/waste.ts';

export type Session =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'anonymous' }
  | { kind: 'signedIn'; user: User };

export interface Auth {
  session: Session;
  reload: () => void;
  login: (input: LoginIn) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth, AuthProvider icinde kullanilmali');
  return auth;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ kind: 'loading' });

  const reload = useCallback(() => {
    setSession({ kind: 'loading' });
    waste.getMe().then(
      (user) => setSession({ kind: 'signedIn', user }),
      (e: unknown) =>
        setSession(
          e instanceof ApiError && e.status === 401
            ? { kind: 'anonymous' }
            : { kind: 'error', message: errorMessage(e) },
        ),
    );
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setSession({ kind: 'anonymous' }));
    reload();
    return () => setUnauthorizedHandler(() => {});
  }, [reload]);

  const auth = useMemo<Auth>(
    () => ({
      session,
      reload,
      login: async (input) => {
        const user = await waste.login(input);
        setSession({ kind: 'signedIn', user });
      },
      logout: async () => {
        await waste.logout();
        setSession({ kind: 'anonymous' });
      },
    }),
    [session, reload],
  );

  return <AuthContext value={auth}>{children}</AuthContext>;
}
