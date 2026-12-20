import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../app/AuthContext.tsx';
import { ROLE_HOME } from '../app/RequireRole.tsx';
import { DemoBadge, RoleBadge } from '../components/ui/Badges.tsx';
import { ErrorAlert } from '../components/ui/Feedback.tsx';
import { Icon, type IconName } from '../components/ui/Icon.tsx';
import { useSubmit } from '../hooks/useSubmit.ts';
import { DEMO_ACCOUNTS } from '../services/mockApi.ts';

const NAV_LINKS: { to: string; label: string; end: boolean; icon: IconName }[] = [
  { to: '/', label: 'Durum', end: true, icon: 'house' },
  { to: '/vatandas', label: 'Vatandaş', end: false, icon: 'leaf' },
  { to: '/teslim', label: 'Teslim', end: false, icon: 'package-plus' },
  { to: '/gorevli', label: 'Görevli', end: false, icon: 'clipboard-check' },
  { to: '/yonetim', label: 'Yönetim', end: false, icon: 'chart-column' },
];

const PAGE_TITLES: Record<string, string> = {
  ...Object.fromEntries(NAV_LINKS.map((l) => [l.to, l.label])),
  '/giris': 'Giriş',
  '/kvkk': 'KVKK Aydınlatma Metni',
};

export function AppLayout() {
  const { user, mode, logout, login, switchMode } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { pending: busy, error, run } = useSubmit();

  useEffect(() => {
    document.title = `${PAGE_TITLES[pathname] ?? 'Sayfa bulunamadı'} · WASTE`;
  }, [pathname]);

  // Cikis basarisizsa kullanici oturumda kalir ve hatayi gorur.
  function handleLogout() {
    void run(async () => {
      await logout();
      navigate('/giris');
    });
  }

  function handleDemoRoleSwitch(email: string, password: string) {
    void run(async () => {
      const next = await login({ email, password });
      navigate(ROLE_HOME[next.role]);
    });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand"
      >
        İçeriğe geç
      </a>

      {/* DEMO / Canli API mod cubugu */}
      <div className="border-b border-support bg-deep text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'demo' ? (
              <>
                <DemoBadge label="DEMO MODU" />
                <span className="text-white/85">Sahte veri ile çalışıyor (sözleşmeye uyumlu).</span>
              </>
            ) : (
              <span className="font-semibold text-accent">CANLI API MODU (/api/v1)</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === 'demo' ? (
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 hidden text-white/70 sm:inline">Hızlı rol:</span>
                {DEMO_ACCOUNTS.map((acc) => {
                  const active = user?.email === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={busy}
                      onClick={() => handleDemoRoleSwitch(acc.email, acc.password)}
                      className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                        active
                          ? 'bg-accent text-deep'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {acc.role === 'CITIZEN' ? 'Vatandaş' : acc.role === 'OPERATOR' ? 'Görevli' : 'Yönetici'}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <button
              type="button"
              disabled={busy}
              onClick={() => void run(() => switchMode(mode === 'demo' ? 'live' : 'demo'))}
              className="rounded-md border border-white/25 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/10"
            >
              {mode === 'demo' ? 'Canlı API’ye geç' : 'DEMO moduna geç'}
            </button>
          </div>
        </div>
      </div>

      {/* Ana ust menu */}
      <header className="bg-brand bg-gradient-to-r from-forest to-brand text-white shadow-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/brand/WASTE_Logo_Beyaz.png"
              alt="WASTE"
              className="h-8 w-auto object-contain"
            />
          </Link>

          <nav
            aria-label="Ana gezinme"
            className="order-3 flex w-full items-center gap-1 sm:order-none sm:w-auto sm:gap-1.5"
          >
            {NAV_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `flex flex-1 flex-col items-center gap-0.5 whitespace-nowrap rounded-lg px-1 py-1.5 text-xs font-medium transition sm:flex-none sm:flex-row sm:gap-1.5 sm:px-2.5 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive ? 'bg-white/15 font-semibold text-white ring-1 ring-inset ring-white/40' : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon name={l.icon} className="h-5 w-5 sm:hidden lg:block lg:h-4 lg:w-4" />
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 text-xs">
            {user ? (
              <>
                <span className="hidden font-medium text-white/95 md:inline">{user.name}</span>
                <RoleBadge role={user.role} />
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 px-2.5 py-1 font-semibold text-white hover:bg-white/15"
                >
                  <Icon name="log-out" className="h-3.5 w-3.5" />
                  Çıkış
                </button>
              </>
            ) : (
              <Link
                to="/giris"
                className="rounded-lg bg-accent px-3 py-1.5 font-semibold text-deep transition hover:bg-white"
              >
                Giriş yap
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="icerik" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 focus:outline-none">
        {error ? (
          <div className="mb-4">
            <ErrorAlert message={error} />
          </div>
        ) : null}
        <Outlet />
      </main>

      <footer className="border-t border-support bg-white/80 py-4 text-xs text-ink/80">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4">
          <span>WASTE · Growtogether (KodRota 2026) — Bugünün atıkları, yarının enerjisi.</span>
          <div className="flex items-center gap-4">
            <Link to="/kvkk" className="inline-block py-1.5 font-medium text-brand underline hover:text-deep">
              KVKK Aydınlatma Metni
            </Link>
            <span>Puanların parasal değeri yoktur.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
