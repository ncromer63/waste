import { NavLink, Outlet } from 'react-router';

const links = [
  { to: '/', label: 'Durum' },
  { to: '/vatandas', label: 'Vatandaş' },
  { to: '/gorevli', label: 'Görevli' },
  { to: '/yonetim', label: 'Yönetim' },
];

export function AppLayout() {
  return (
    <div className="min-h-dvh">
      <header className="bg-brand text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <span className="text-lg font-bold tracking-wide">WASTE</span>
          <nav className="flex gap-3 text-sm">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end
                className={({ isActive }) => (isActive ? 'font-semibold underline' : 'opacity-80')}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
