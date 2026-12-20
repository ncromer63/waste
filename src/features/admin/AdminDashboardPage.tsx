import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DemoBadge } from '../../components/ui/Badges.tsx';
import { CountUp } from '../../components/ui/CountUp.tsx';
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
        <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-support/60 p-4 text-xs text-deep">
          <DemoBadge />
          <span>
            Bu özet sentetik demo teslim kayıtlarını içerir. Gerçek saha raporlamasında yalnızca doğrulanmış gerçek
            tartımlar kullanılır.
          </span>
        </div>
      ) : null}

      <section aria-label="Toplu etki kartları" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          emphasis
          icon="leaf"
          label="Toplam Önlenen Emisyon (Tahmini Potansiyel)"
          value={<CountUp value={dashboard.co2eAvoidedKg} format={formatCo2e} />}
          badge={
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-brand">
              ANA İKLİM METRİĞİ
            </span>
          }
          hint={`Kaynak: ${dashboard.methodology.climateSource} · Sürüm: ${dashboard.methodology.coefficientVersion}`}
        />

        <StatCard
          icon="scale"
          tone="lagoon"
          label="Doğrulanmış Toplam Atık"
          value={<CountUp value={dashboard.verifiedKg} format={formatKg} />}
          hint="Reddedilen ve bekleyen kayıtlar hariçtir."
        />

        <StatCard
          icon="zap"
          tone="sprout"
          label="Teorik Biyogaz Enerjisi"
          value={<CountUp value={dashboard.energyKwh} format={formatKwh} />}
          badge={
            <span className="rounded-full bg-support px-2.5 py-0.5 text-xs font-medium text-deep">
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
      <section className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-deep">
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
            <h1 className="text-3xl font-semibold tracking-tight text-deep sm:text-4xl">Yönetici Paneli</h1>
            {dashboard?.includesDemoData ? <DemoBadge label="DEMO VERİ İÇERİR" /> : null}
          </div>
          <p className="mt-2 text-sm text-ink/80">
            Yalnızca doğrulanmış organik atık teslimlerinden hesaplanan toplu etki ve tür dağılımı.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-semibold text-deep transition hover:bg-support focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
