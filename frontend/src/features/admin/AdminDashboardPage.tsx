import { RefreshButton } from '../../components/ui/RefreshButton.tsx';
import { Suspense, lazy } from 'react';
import { DemoBadge } from '../../components/ui/Badges.tsx';
import { CountUp } from '../../components/ui/CountUp.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { ImpactPanel } from '../../components/ui/ImpactPanel.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { api } from '../../services/api.ts';
import { formatCo2e, formatKg, formatKwh } from '../../services/format.ts';
import type { AdminDashboard } from '../../services/types.ts';

function ChartUnavailable(_: { rows: AdminDashboard['byWasteType'] }) {
  return <p className="text-sm text-ink/80">Grafik yüklenemedi; değerler tabloda.</p>;
}

/** Grafik kutuphanesi buyuktur; yalniz yonetici paneli acilinca iner. Inmezse sayfa yine calisir. */
const WasteTypeChart = lazy(() => import('./WasteTypeChart.tsx').catch(() => ({ default: ChartUnavailable })));

/** T-80: Yonetici paneli icerigi (test edilebilir saf gorunum). */
export function AdminDashboardContent({ dashboard }: { dashboard: AdminDashboard }) {
  return (
    <>
      {dashboard.includesDemoData ? (
        <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-support/60 p-4 text-xs text-deep">
          <DemoBadge />
          <span>
            Bu özet sentetik demo teslim kayıtlarını içerir. Gerçek saha raporlamasında yalnızca doğrulanmış gerçek
            tartımlar kullanılır.
          </span>
        </div>
      ) : null}

      <ImpactPanel
        ariaLabel="Toplu etki özeti"
        label="Toplam Önlenen Emisyon (Tahmini Potansiyel)"
        value={<CountUp value={dashboard.co2eAvoidedKg} format={formatCo2e} />}
        hint={`Kaynak: ${dashboard.methodology.climateSource} · Sürüm: ${dashboard.methodology.coefficientVersion}`}
        rows={[
          {
            label: 'Doğrulanmış Toplam Atık',
            tone: 'lagoon',
            value: <CountUp value={dashboard.verifiedKg} format={formatKg} />,
            hint: 'Reddedilen ve bekleyen kayıtlar hariçtir.',
          },
          {
            label: 'Teorik Biyogaz Enerjisi',
            tone: 'sprout',
            value: <CountUp value={dashboard.energyKwh} format={formatKwh} />,
            badge: <span className="rounded-full bg-support px-2.5 py-0.5 text-xs font-medium text-deep">Örnek katsayı</span>,
            hint: 'Teorik brüt kimyasal enerji.',
          },
          {
            label: 'Bekleyen Teslim',
            tone: 'gold',
            value: String(dashboard.pendingCount),
            hint: 'Görevli doğrulaması bekleyen kayıtlar',
          },
          {
            label: 'Kayıtlı Kullanıcı',
            value: String(dashboard.userCount),
            hint: 'Sistemdeki kayıtlı vatandaş/kullanıcı sayısı',
          },
        ]}
      />

      {/* Recharts Tur Dagilimi Grafigi + Tablo */}
      <section className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-deep">
              Atık Türüne Göre Doğrulanmış Miktar (kg)
            </h2>
            <p className="mt-1 text-xs text-ink/75">Sadece doğrulanmış teslimlerin kilogram toplamı.</p>
          </div>
          {dashboard.includesDemoData ? <DemoBadge /> : null}
        </div>

        {dashboard.byWasteType.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="Henüz doğrulanmış dağılım verisi yok"
              description="Teslimler doğrulandıkça atık türü bazlı grafik otomatik olarak oluşacaktır."
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="h-72 w-full lg:col-span-2">
              <Suspense fallback={<LoadingState compact label="Grafik yükleniyor…" />}>
                <WasteTypeChart rows={dashboard.byWasteType} />
              </Suspense>
            </div>

            <div className="overflow-x-auto">
              <table aria-label="Atık türüne göre doğrulanmış miktar tablosu" className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-ink/10 text-xs text-ink/75">
                    <th className="py-2 font-semibold">Atık Türü</th>
                    <th className="py-2 text-right font-semibold">Miktar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {dashboard.byWasteType.map((row) => (
                    <tr key={row.code}>
                      <td className="py-3 font-medium text-deep">{row.name}</td>
                      <td className="py-3 text-right font-semibold text-brand">{formatKg(row.verifiedKg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-[var(--radius-card)] border border-ink/10 bg-support/50 p-5 text-xs leading-relaxed text-ink/80">
        <strong className="font-semibold text-deep">Metodoloji ve Sınırlamalar: </strong>
        {dashboard.methodology.note} ({dashboard.methodology.climateSource} ·{' '}
        <code>{dashboard.methodology.coefficientVersion}</code>)
      </section>
    </>
  );
}

export function AdminDashboardPage() {
  const { data: dashboard, error, loading, refresh: loadDashboard } = useResource(api.adminDashboard);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="page-title">Yönetici Paneli</h1>
            {dashboard?.includesDemoData ? <DemoBadge label="DEMO VERİ İÇERİR" /> : null}
          </div>
          <p className="mt-2 text-sm text-ink/80">
            Yalnızca doğrulanmış organik atık teslimlerinden hesaplanan toplu etki ve tür dağılımı.
          </p>
        </div>

        <RefreshButton onRefresh={loadDashboard} label="Verileri Yenile" />
      </div>

      {error ? <ErrorAlert message={error} onRetry={loadDashboard} /> : null}

      {loading ? (
        <LoadingState label="Yönetim özeti hesaplanıyor…" />
      ) : dashboard ? (
        <AdminDashboardContent dashboard={dashboard} />
      ) : null}
    </div>
  );
}
