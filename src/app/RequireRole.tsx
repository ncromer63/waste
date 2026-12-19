import { Outlet } from 'react-router';
import { ErrorAlert, LoadingState, UnauthorizedState } from '../components/ui/Feedback.tsx';
import type { Role } from '../services/types.ts';
import { useAuth } from './AuthContext.tsx';

export const ROLE_HOME: Record<Role, string> = {
  CITIZEN: '/vatandas',
  OPERATOR: '/gorevli',
  ADMIN: '/yonetim',
};

/** Yalniz gosterim kolayligi; asil yetki kontrolu sunucudadir. */
export function RequireRole({ roles, label }: { roles: Role[]; label: string }) {
  const { user, loading, error, refreshUser } = useAuth();
  if (loading) return <LoadingState label="Oturum kontrol ediliyor…" />;
  if (error) return <ErrorAlert message={error} onRetry={() => void refreshUser()} />;
  if (!user || !roles.includes(user.role)) {
    return <UnauthorizedState requiredRole={label} currentRole={user?.role ?? null} />;
  }
  return <Outlet />;
}
