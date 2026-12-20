import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router';
import { useAuth } from '../app/AuthContext.tsx';
import { ROLE_HOME } from '../app/RequireRole.tsx';
import { DemoBadge, RoleBadge } from '../components/ui/Badges.tsx';
import { ErrorAlert } from '../components/ui/Feedback.tsx';
import { SystemStatusChip } from '../components/ui/SystemStatusChip.tsx';
import { Icon, type IconName } from '../components/ui/Icon.tsx';
import { useSubmit } from '../hooks/useSubmit.ts';
import { DEMO_ACCOUNTS } from '../services/mockApi.ts';
import type { Role } from '../services/types.ts';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
  /** Telefonda yer acmak icin gizlenir; logo ayni yere gider. */
  desktopOnly?: boolean;
}

function getNavLinks(role: Role | null): NavItem[] {
  const links: NavItem[] = [
    { to: '/', label: 'Ana sayfa', icon: 'house', end: true, desktopOnly: role === 'CITIZEN' },
  ];
  if (role === 'CITIZEN') {
    links.push(
      { to: '/vatandas', label: 'Panelim', icon: 'layout-dashboard' },
      { to: '/cuzdan', label: 'Cüzdan', icon: 'wallet' },
      { to: '/teslim', label: 'Teslim', icon: 'package-plus' },
      { to: '/magaza', label: 'Mağaza', icon: 'gift' },
      { to: '/kurum', label: 'Kurum', icon: 'users' },
    );
  }
  if (role === 'OPERATOR' || role === 'ADMIN') {
    links.push({ to: '/gorevli', label: 'Görevli', icon: 'clipboard-check' });
  }
  if (role === 'ADMIN') {
    links.push({ to: '/yonetim', label: 'Yönetim', icon: 'chart-column' });
  }
  links.push({ to: '/seffaflik', label: 'Şeffaflık', icon: 'eye' });
  return links;
}

const PAGE_TITLES: Record<string, string> = {
  '/': 'Ana sayfa',
  '/seffaflik': 'Şeffaflık',
  '/vatandas': 'Panelim',
  '/durum': 'Sistem durumu',
  '/cuzdan': 'Cüzdan',
  '/teslim': 'Teslim',
  '/magaza': 'Mağaza',
  '/kurum': 'Kurum',
  '/gorevli': 'Görevli',
  '/yonetim': 'Yönetim',
  '/hesabim': 'Hesabım',
  '/giris': 'Giriş',
  '/kvkk': 'KVKK Aydınlatma Metni',
};

export function AppLayout() {
  const { user, mode, logout, login, switchMode } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const { pending: busy, error, run } = useSubmit();
  const navLinks = getNavLinks(user?.role ?? null);

  useEffect(() => {
    document.title = `${PAGE_TITLES[pathname] ?? 'Sayfa bulunamadı'} · WASTE`;
  }, [pathname]);

  // Yeni sayfa bastan acilir ve odak icerige gecer; geri/ileri tusunda tarayicinin konumu korunur.
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (navigationType === 'POP') return;
    window.scrollTo(0, 0);
    document.getElementById('icerik')?.focus({ preventScroll: true });
  }, [pathname, navigationType]);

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
    <div className="flex min-h-dvh flex-col bg-canvas pb-16 text-ink lg:pb-0">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand"
      >
        İçeriğe geç
      </a>

      {/* Ince ve sade DEMO / Canli API ust cubugu */}
      <div className="bg-deep text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {mode === 'demo' ? (
              <>
                <DemoBadge label="DEMO MODU" />
                <span className="truncate text-white/80">Örnek veri ile çalışıyor.</span>
              </>
            ) : (
              <span className="font-medium text-accent">Canlı API (/api/v1)</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {mode === 'demo' ? (
              <div className="flex flex-wrap items-center gap-1">
                {DEMO_ACCOUNTS.map((acc) => {
                  const active = user?.email === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={busy}
                      onClick={() => handleDemoRoleSwitch(acc.email, acc.password)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                        active
                          ? 'bg-accent text-deep'
                          : 'bg-white/10 text-white/90 hover:bg-white/20'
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
              className="rounded-full border border-white/25 px-2.5 py-0.5 text-xs font-medium text-white/95 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            >
              {mode === 'demo' ? 'Canlı API’ye geç' : 'DEMO moduna geç'}
            </button>
          </div>
        </div>
      </div>

      {/* Yapiskan ust cubuk. Telefonda bulaniklik yok: backdrop-filter, alttaki sabit menuyu basliga hapseder. */}
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-white lg:bg-white/85 lg:backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link
            to="/"
            className="flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            <img
              src="/brand/WASTE_Ana_Logo.png"
              alt="WASTE"
              className="h-8 w-auto object-contain"
            />
          </Link>

          <nav
            aria-label="Ana gezinme"
            className="fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-ink/10 bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:static lg:min-w-0 lg:items-center lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0"
          >
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `${item.desktopOnly ? 'hidden lg:flex' : 'flex'} min-w-0 flex-1 flex-col items-center justify-center gap-0.5 whitespace-nowrap pb-1.5 pt-1 text-xs font-medium tracking-tight transition-colors lg:flex-none lg:rounded-full lg:px-3 lg:py-1.5 lg:text-sm lg:tracking-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    isActive
                      ? 'font-semibold text-brand lg:bg-support lg:font-medium'
                      : 'text-ink/80 hover:bg-ink/5 hover:text-deep'
                  }`
                }
              >
                <span
                  className={`grid h-7 w-12 place-items-center rounded-full transition-colors lg:hidden ${
                    pathname === item.to ? 'bg-support' : ''
                  }`}
                >
                  <Icon name={item.icon} className="h-5 w-5" />
                </span>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 text-xs">
            {user ? (
              <>
                <Link
                  to="/hesabim"
                  className="hidden max-w-32 truncate font-medium text-deep hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:inline"
                  title="Hesabım"
                >
                  {user.name}
                </Link>
                <Link
                  to="/hesabim"
                  aria-label="Hesabım"
                  className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <RoleBadge role={user.role} />
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-deep transition hover:border-brand/30 hover:bg-support focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <Icon name="log-out" className="h-3.5 w-3.5" />
                  Çıkış
                </button>
              </>
            ) : (
              <Link
                to="/giris"
                className="rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Giriş
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="icerik" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12 focus:outline-none">
        {error ? (
          <div className="mb-6">
            <ErrorAlert message={error} />
          </div>
        ) : null}
        {/* Mod (DEMO/Canli) degisince sayfa yeniden baglanir; ilk acilista DEMO'da yuklenen veri canliya gecince kalmaz. */}
        <div key={mode}>
          <div key={pathname} className="page-enter">
            <Outlet />
          </div>
        </div>
      </main>

      <footer className="border-t border-ink/10 bg-white py-10 text-xs text-ink/75">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <img src="/brand/WASTE_Ana_Logo.png" alt="WASTE" className="h-6 w-auto object-contain" />
              <span className="text-ink/70">
                Growtogether · Organik atıktan şeffaf çevresel etkiye.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <Link to="/seffaflik" className="font-medium text-deep hover:text-brand">
                Şeffaflık
              </Link>
              <Link to="/kvkk" className="font-medium text-deep hover:text-brand">
                KVKK
              </Link>
              {user ? (
                <Link to="/hesabim" className="font-medium text-deep hover:text-brand">
                  Hesabım
                </Link>
              ) : null}
              <SystemStatusChip />
            </div>
          </div>

          <div className="border-t border-ink/10 pt-4 text-ink/70">
            Puanların parasal değeri yoktur; nakde çevrilmez, devredilmez.
          </div>
        </div>
      </footer>
    </div>
  );
}
