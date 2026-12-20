import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router';
import { useAuth } from '../app/AuthContext.tsx';
import { DemoBadge, RoleBadge } from '../components/ui/Badges.tsx';
import { ErrorAlert } from '../components/ui/Feedback.tsx';
import { SystemStatusChip } from '../components/ui/SystemStatusChip.tsx';
import { OfflineNotice } from '../pwa/OfflineNotice.tsx';
import { Icon, type IconName } from '../components/ui/Icon.tsx';
import { useSubmit } from '../hooks/useSubmit.ts';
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
  const { user, mode, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const { pending: busy, error, run } = useSubmit();
  const navLinks = getNavLinks(user?.role ?? null);
  const tabs = navLinks.filter((item) => !item.desktopOnly);
  const activeTab = tabs.findIndex((item) => item.to === pathname);

  // Gecis yonu sekme sirasindan cikar. Ilk acilista ve sekme disi sayfalarda yon yoktur.
  const [visit, setVisit] = useState<{ tab: number; path: string; dir?: 'ileri' | 'geri' }>({ tab: activeTab, path: pathname });
  if (visit.path !== pathname) {
    const known = visit.tab >= 0 && activeTab >= 0;
    setVisit({ tab: activeTab, path: pathname, dir: known ? (activeTab > visit.tab ? 'ileri' : 'geri') : undefined });
  }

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

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-canvas pb-16 text-ink lg:pb-0">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand"
      >
        İçeriğe geç
      </a>

      {/* Yapiskan ust cubuk. Bulaniklik yok: backdrop-filter kaydirmayi yavaslatir ve alttaki sabit menuyu basliga hapseder. */}
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <div className="flex shrink-0 items-center gap-2.5">
          <Link
            to="/"
            className="flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            <img
              src="/brand/WASTE_Ana_Logo_Kucuk.png"
              alt="WASTE"
              width={402}
              height={112}
              className="h-8 w-auto object-contain"
            />
          </Link>
          {mode === 'demo' ? (
            <span title="Örnek veri ile çalışıyor.">
              <span className="sm:hidden">
                <DemoBadge />
              </span>
              <span className="hidden sm:inline-flex">
                <DemoBadge label="DEMO MODU" />
              </span>
            </span>
          ) : null}
          </div>

          <nav
            aria-label="Ana gezinme"
            className="fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-ink/10 bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:static lg:min-w-0 lg:items-center lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0"
          >
            {activeTab >= 0 ? (
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-1 top-1 lg:hidden">
                <span
                  className="tab-marker flex justify-center"
                  style={{ width: `${100 / tabs.length}%`, transform: `translateX(${activeTab * 100}%)` }}
                >
                  <span className="h-7 w-12 rounded-full bg-hill-far" />
                </span>
              </span>
            ) : null}
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `${item.desktopOnly ? 'hidden lg:flex' : 'flex'} press min-w-0 flex-1 flex-col items-center justify-center gap-0.5 whitespace-nowrap pb-1.5 pt-1 text-xs font-medium tracking-tight transition-colors lg:flex-none lg:rounded-full lg:px-3 lg:py-1.5 lg:text-sm lg:tracking-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    isActive
                      ? 'font-semibold text-brand lg:bg-support lg:font-medium'
                      : 'text-ink/80 hover:bg-ink/5 hover:text-deep'
                  }`
                }
              >
                <span
                  className={`relative grid h-7 w-12 place-items-center lg:hidden ${pathname === item.to ? 'tab-pop' : ''}`}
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
                  className="hidden max-w-32 truncate font-medium text-deep hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:inline-flex"
                  title="Hesabım"
                >
                  {user.name}
                </Link>
                <Link
                  to="/hesabim"
                  className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <RoleBadge role={user.role} />
                  <span className="sr-only"> · Hesabım</span>
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-deep transition hover:border-brand/30 hover:bg-support focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <Icon name="log-out" className="h-3.5 w-3.5" />
                  <span className="max-sm:sr-only">Çıkış</span>
                </button>
              </>
            ) : (
              <Link
                to="/giris"
                className="min-h-9 rounded-action bg-brand px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Giriş
              </Link>
            )}
          </div>
        </div>
      </header>

      <OfflineNotice />

      <main id="icerik" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12 focus:outline-none">
        {error ? (
          <div className="mb-6">
            <ErrorAlert message={error} />
          </div>
        ) : null}
        {/* Mod (DEMO/Canli) degisince sayfa yeniden baglanir; ilk acilista DEMO'da yuklenen veri canliya gecince kalmaz. */}
        <div key={mode}>
          <div key={pathname} data-dir={visit.dir} className="page-enter">
            <Outlet />
          </div>
        </div>
      </main>

      <footer className="border-t border-ink/10 bg-white py-10 text-xs text-ink/75">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <img src="/brand/WASTE_Ana_Logo_Kucuk.png" alt="WASTE" className="h-6 w-auto object-contain" />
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
