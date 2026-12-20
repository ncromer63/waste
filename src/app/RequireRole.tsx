import { Outlet } from 'react-router';
import { ErrorAlert, LoadingState, UnauthorizedState } from '../components/ui/Feedback.tsx';
import { ROLE_LABELS } from '../components/ui/Badges.tsx';
import type { Role } from '../services/types.ts';
import { useAuth } from './AuthContext.tsx';

export const ROLE_HOME: Record<Role, string> = {
  CITIZEN: '/cuzdan',
  OPERATOR: '/gorevli',
  ADMIN: '/yonetim',
};

/** Giristen sonra istenen sayfaya doner; rol o sayfayi acamiyorsa kendi paneline gider. */
export function destinationAfterLogin(role: Role, from: unknown): string {
  if (typeof from !== 'string' || !/^\/(?![/\\])/.test(from) || from.startsWith('/giris')) return ROLE_HOME[role];
  const path = from.split('?')[0]!;
  const allowed = ['/vatandas', '/cuzdan', '/teslim', '/magaza'].includes(path)
    ? role === 'CITIZEN'
    : path === '/gorevli'
      ? role !== 'CITIZEN'
      : path === '/yonetim'
        ? role === 'ADMIN'
        : true;
  return allowed ? from : ROLE_HOME[role];
}

/** Yalniz gosterim kolayligi; asil yetki kontrolu sunucudadir. */
export function RequireRole({ roles, label }: { roles: Role[]; label: string }) {
  const { user, loading, error, refreshUser } = useAuth();
  if (loading) return <LoadingState label="Oturum kontrol ediliyor…" />;
  if (error) return <ErrorAlert message={error} onRetry={() => void refreshUser()} />;
  if (!user || !roles.includes(user.role)) {
    return (
      <UnauthorizedState
        requiredRole={label}
        currentRole={user ? ROLE_LABELS[user.role] : null}
        homeTo={user ? ROLE_HOME[user.role] : undefined}
      />
    );
  }
  return <Outlet />;
}
