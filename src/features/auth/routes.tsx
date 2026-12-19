import { Link, Navigate, Outlet } from 'react-router';
import { EmptyState, ErrorNotice, Loading } from '../../components/ui/feedback.tsx';
import type { Role } from '../../services/types.ts';
import { useAuth } from './AuthContext.tsx';

export const homePath: Record<Role, string> = {
  CITIZEN: '/vatandas',
  OPERATOR: '/gorevli',
  ADMIN: '/yonetim',
};

/** Yalniz yonlendirme kolayligi; asil yetki kontrolu sunucudadir. */
export function RequireRole({ roles }: { roles: Role[] }) {
  const { session, reload } = useAuth();
  if (session.kind === 'loading') return <Loading />;
  if (session.kind === 'error') return <ErrorNotice message={session.message} onRetry={reload} />;
  if (session.kind === 'anonymous') return <Navigate to="/giris" replace />;
  if (!roles.includes(session.user.role)) {
    return (
      <EmptyState title="Bu sayfaya erişiminiz yok">
        <Link className="underline" to={homePath[session.user.role]}>
          Kendi sayfanıza dönün
        </Link>
      </EmptyState>
    );
  }
  return <Outlet />;
}

export function HomeRedirect() {
  const { session, reload } = useAuth();
  if (session.kind === 'loading') return <Loading />;
  if (session.kind === 'error') return <ErrorNotice message={session.message} onRetry={reload} />;
  return <Navigate to={session.kind === 'signedIn' ? homePath[session.user.role] : '/giris'} replace />;
}
