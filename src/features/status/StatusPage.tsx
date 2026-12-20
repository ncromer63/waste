import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { ROLE_HOME } from '../../app/RequireRole.tsx';
import { DemoBadge, ROLE_LABELS } from '../../components/ui/Badges.tsx';
import { StatCard } from '../../components/ui/StatCard.tsx';
import { ApiError, api } from '../../services/api.ts';

type HealthState = { kind: 'loading' } | { kind: 'ok' } | { kind: 'error'; message: string };

/** Sistem durumu ozeti (/durum). */
export function StatusPage() {
  const { mode, user } = useAuth();
  const [liveState, setLiveState] = useState<HealthState>({ kind: 'loading' });

  useEffect(() => {
    api
      .healthLive()
      .then(() => setLiveState({ kind: 'ok' }))
      .catch((e: unknown) =>
        setLiveState({
          kind: 'error',
          message: e instanceof ApiError ? e.message : 'Yerel backend (127.0.0.1:3000) şu an çalışmıyor.',
        }),
      );
  }, []);

  const healthValue =
    liveState.kind === 'loading' ? 'Kontrol ediliyor…' : liveState.kind === 'ok' ? 'Çalışıyor' : 'Erişilemiyor';

  return (
    <div className="space-y-8">
      <section className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src="/brand/WASTE_Uygulama_Ikonu.png" alt="WASTE" className="h-14 w-14 rounded-2xl object-contain" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-semibold tracking-tight text-deep">Sistem Durumu</h1>
                {mode === 'demo' ? <DemoBadge label="DEMO" /> : null}
              </div>
              <p className="mt-1 text-sm text-ink/80">
                Backend bağlantısı, veri modu ve aktif oturum bilgisi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={user ? ROLE_HOME[user.role] : '/giris'}
              className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep"
            >
              {user ? (user.role === 'CITIZEN' ? 'Cüzdanıma git' : 'Panelime git') : 'Giriş yap / kayıt ol'}
            </Link>
            <Link
              to="/"
              className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold text-deep transition hover:bg-support"
            >
              Ana Sayfa
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <StatCard
          icon="activity"
          tone={liveState.kind === 'ok' ? 'brand' : 'gold'}
        label="Canlı Backend Durumu (/api/v1/health)"
          value={healthValue}
          hint={
            liveState.kind === 'error'
              ? `${liveState.message} DEMO modu ile tüm ekranları sözleşmeye uygun sahte veriyle deneyebilirsiniz.`
              : 'Vite proxy üzerinden backend sağlıklı yanıt veriyor.'
          }
          emphasis
        />
        <StatCard
          icon="info"
          tone="lagoon"
        label="Aktif Veri Modu"
          value={mode === 'demo' ? 'DEMO' : 'Canlı API'}
          badge={mode === 'demo' ? <DemoBadge /> : undefined}
          hint={
            mode === 'demo'
              ? 'Sunucuya ulaşılamadığı için örnek veri gösteriliyor. Sunucu açılınca sayfayı yenilemeniz yeterli.'
              : 'Tüm istekler doğrudan /api/v1 ucuna gönderiliyor.'
          }
        />
        <StatCard
          icon="users"
          tone="sprout"
          label="Aktif Oturum"
          value={user ? user.name : 'Oturum yok'}
          hint={user ? `Rol: ${ROLE_LABELS[user.role]} (${user.email})` : 'Devam etmek için giriş yapın.'}
        />
      </section>
    </div>
  );
}
