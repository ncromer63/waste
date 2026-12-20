import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DemoBadge } from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { StatCard } from '../../components/ui/StatCard.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { api } from '../../services/api.ts';
import { formatCo2e, formatKg, formatKwh } from '../../services/format.ts';
import type { AdminDashboard } from '../../services/types.ts';

/** T-80: Yonetici paneli icerigi (test edilebilir saf gorunum). */
export function AdminDashboardContent({ dashboard }: { dashboard: AdminDashboard }) {
  return (
    <>
      {dashboard.includesDemoData ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-accent bg-support/70 p-3.5 text-xs text-deep">
          <DemoBadge />
          <span>
            Bu özet sentetik demo teslim kayıtlarını içerir. Gerçek saha raporlamasında yalnızca doğrulanmış gerçek
            tartımlar kullanılır.
          </span>
        </div>
      ) : null}

      <section aria-label="Toplu etki kartları" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          emphasis
          icon="leaf"
          label="Toplam Önlenen Emisyon (Tahmini Potansiyel)"
          value={formatCo2e(dashboard.co2eAvoidedKg)}
          badge={
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
              ANA İKLİM METRİĞİ
            </span>
          }
          hint={`Kaynak: ${dashboard.methodology.climateSource} · Sürüm: ${dashboard.methodology.coefficientVersion}`}
        />

        <StatCard
          icon="scale"
          tone="lagoon"
          label="Doğrulanmış Toplam Atık"
          value={formatKg(dashboard.verifiedKg)}
          hint="Reddedilen ve bekleyen kayıtlar hariçtir."
        />

        <StatCard
          icon="zap"
          tone="sprout"
          label="Teorik Biyogaz Enerjisi"
          value={formatKwh(dashboard.energyKwh)}
          badge={
            <span className="rounded-md bg-support px-2 py-0.5 text-xs font-semibold text-deep">
              Örnek katsayı
            </span>
          }
          hint="Teorik brüt kimyasal enerji."
        />

        <StatCard
          icon="users"
          tone="lagoon"
          label="Kayıtlı Kullanıcı"
          value={String(dashboard.userCount)}
          hint="Sistemdeki kayıtlı vatandaş/kullanıcı sayısı"
        />

        <StatCard
          icon="clock"
          tone="gold"
          label="Bekleyen Teslim"
          value={String(dashboard.pendingCount)}
          hint="Görevli doğrulaması bekleyen kayıtlar"
        />
      </section>

      {/* Recharts Tur Dagilimi Grafigi + Tablo */}
      <section className="rounded-2xl border border-support bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-deep">Atık Türüne Göre Doğrulanmış Miktar (kg)</h2>
            <p className="text-xs text-ink/80">Sadece doğrulanmış teslimlerin kilogram toplamı.</p>
          </div>
          {dashboard.includesDemoData ? <DemoBadge /> : null}
        </div>

        {dashboard.byWasteType.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Henüz doğrulanmış dağılım verisi yok"
              description="Teslimler doğrulandıkça atık türü bazlı grafik otomatik olarak oluşacaktır."
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-6 lg:grid-cols-3">
            <div className="h-72 w-full lg:col-span-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.byWasteType} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-support)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--color-ink)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'var(--color-ink)', fontSize: 12 }} unit=" kg" />
                  <Tooltip
                    formatter={(value: number | string) => [formatKg(Number(value)), 'Doğrulanmış']}
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: 'var(--color-support)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="verifiedKg" fill="var(--color-brand)" radius={[8, 8, 0, 0]} maxBarSize={64} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
              <table aria-label="Atık türüne göre doğrulanmış miktar tablosu" className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-support text-xs text-ink/80">
                    <th className="py-2 font-semibold">Atık Türü</th>
                    <th className="py-2 text-right font-semibold">Miktar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-support">
                  {dashboard.byWasteType.map((row) => (
                    <tr key={row.code}>
                      <td className="py-2.5 font-medium text-deep">{row.name}</td>
                      <td className="py-2.5 text-right font-bold text-brand">{formatKg(row.verifiedKg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-support bg-support/50 p-4 text-xs leading-relaxed text-ink/80">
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-deep">Yönetici Paneli</h1>
            {dashboard?.includesDemoData ? <DemoBadge label="DEMO VERİ İÇERİR" /> : null}
          </div>
          <p className="mt-1 text-sm text-ink/80">
            Yalnızca doğrulanmış (VERIFIED) organik atık teslimlerinden hesaplanan toplu etki ve tür dağılımı.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-1.5 rounded-xl border border-ink/15 bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-support focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <Icon name="refresh-cw" className="h-3.5 w-3.5" />
          Verileri Yenile
        </button>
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
