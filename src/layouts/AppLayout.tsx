import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../features/auth/AuthContext.tsx';
import { useSubmit } from '../hooks/useSubmit.ts';
import type { Role } from '../services/types.ts';

const links: Record<Role, { to: string; label: string }[]> = {
  CITIZEN: [
    { to: '/vatandas', label: 'Katkım' },
    { to: '/teslim', label: 'Teslim' },
  ],
  OPERATOR: [{ to: '/gorevli', label: 'Teslimler' }],
  ADMIN: [
    { to: '/yonetim', label: 'Yönetim' },
    { to: '/gorevli', label: 'Teslimler' },
  ],
};

export function AppLayout() {
  const { session, logout } = useAuth();
  const { pending, error, run } = useSubmit();
  const user = session.kind === 'signedIn' ? session.user : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-brand text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 px-4 py-2">
          <Link to="/" className="flex min-h-11 items-center">
            <img
              src="/brand/WASTE_Yazi_Logosu_Beyaz.png"
              alt="WASTE ana sayfa"
              width={736}
              height={133}
              className="h-5 w-auto"
            />
          </Link>
          {user ? (
            <nav aria-label="Ana menü" className="flex flex-wrap items-center gap-x-5">
              {links[user.role].map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) =>
                    `flex min-h-11 items-center underline-offset-4 ${isActive ? 'font-bold underline' : 'hover:underline'}`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
              <button
                type="button"
                disabled={pending}
                onClick={() => void run(logout)}
                className="min-h-11 cursor-pointer underline-offset-4 hover:underline"
              >
                Çıkış
              </button>
            </nav>
          ) : null}
        </div>
        {user && error ? (
          <p role="alert" className="bg-white px-4 py-2 text-center text-danger">
            Çıkış yapılamadı. {error}
          </p>
        ) : null}
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="mx-auto flex w-full max-w-5xl gap-5 px-4 py-4 text-sm">
        <Link to="/kvkk" className="underline">
          KVKK
        </Link>
        <Link to="/durum" className="underline">
          Sistem durumu
        </Link>
      </footer>
    </div>
  );
}
