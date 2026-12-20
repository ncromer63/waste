import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { ROLE_HOME } from '../../app/RequireRole.tsx';
import { DemoBadge } from '../../components/ui/Badges.tsx';
import { StatCard } from '../../components/ui/StatCard.tsx';
import { ApiError, api } from '../../services/api.ts';

type HealthState = { kind: 'loading' } | { kind: 'ok' } | { kind: 'error'; message: string };

/** V0 kapisi: frontend proxy uzerinden backend'e ulasiyor mu + hizli baslangic. */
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
    <div className="space-y-6">
      <section className="rounded-2xl border border-brand/20 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src="/brand/WASTE_Uygulama_Ikonu.png" alt="WASTE" className="h-14 w-14 rounded-xl object-contain" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-deep">WASTE · Growtogether</h1>
                {mode === 'demo' ? <DemoBadge label="DEMO" /> : null}
              </div>
              <p className="mt-1 text-sm text-ink/80">
                Bugünün atıkları, yarının enerjisi. Organik atık teslim, tartım doğrulama ve tahmini iklim etkisi
                platformu.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={user ? ROLE_HOME[user.role] : '/giris'}
              className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-deep"
            >
              {user ? 'Panelime Git' : 'Giriş Yap / Kayıt Ol'}
            </Link>
            <Link
              to="/gorevli"
              className="rounded-xl border border-brand/30 bg-support px-4 py-2.5 text-sm font-semibold text-deep transition hover:bg-accent/25"
            >
              Görevli Paneli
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
              ? 'Üst çubuktan tek tıkla rol değiştirebilir veya Canlı API moduna geçebilirsiniz.'
              : 'Tüm istekler doğrudan /api/v1 ucuna gönderiliyor.'
          }
        />
        <StatCard
          icon="users"
          tone="sprout"
        label="Aktif Oturum"
          value={user ? user.name : 'Oturum yok'}
          hint={user ? `Rol: ${user.role} (${user.email})` : 'Devam etmek için giriş yapın.'}
        />
      </section>
    </div>
  );
}
