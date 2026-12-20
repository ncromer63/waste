import { Link } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { DemoBadge, isDemoDeposit, StatusBadge } from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { StatCard } from '../../components/ui/StatCard.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { ApiError, api, errorMessage } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatKwh, formatPoints } from '../../services/format.ts';
import type { CitizenSummary } from '../../services/types.ts';

const POLL_MS = 3000;
const RECENT_COUNT = 5;

/** Ozet veya puan defteri alinamazsa teslimler yine gosterilir. 404: uc backend'de henuz yok (V1). */
export async function loadDashboard() {
  const [summary, deposits, transactions] = await Promise.allSettled([
    api.citizenSummary(),
    api.myDeposits(100),
    api.pointTransactions(),
  ]);
  if (deposits.status === 'rejected') throw deposits.reason;

  const summaryFailure: unknown = summary.status === 'rejected' ? summary.reason : null;
  const summaryUnavailable = summaryFailure instanceof ApiError && summaryFailure.status === 404;
  return {
    deposits: deposits.value,
    summary: summary.status === 'fulfilled' ? summary.value : null,
    summaryUnavailable,
    summaryError: summaryFailure !== null && !summaryUnavailable ? errorMessage(summaryFailure) : null,
    /** null: alinamadi (bos defterle karistirilmamali). */
    transactions: transactions.status === 'fulfilled' ? transactions.value : null,
  };
}

export function CitizenDashboardPage() {
  const { user, mode } = useAuth();
  const { data, error, loading, refresh } = useResource(loadDashboard, POLL_MS);
  const includesDemo = mode === 'demo' || (data?.deposits.some(isDemoDeposit) ?? false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-deep">Merhaba{user ? `, ${user.name}` : ''}</h1>
            {includesDemo ? <DemoBadge label="DEMO VERİ İÇERİR" /> : null}
          </div>
          <p className="mt-1 text-sm text-ink/80">
            Doğrulanmış organik atık teslimlerinizin tahmini iklim ve enerji katkısı aşağıda özetlenmiştir.
          </p>
        </div>

        <Link
          to="/teslim"
          className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-deep"
        >
          + Yeni Teslim Oluştur
        </Link>
      </div>

      {error ? <ErrorAlert message={error} onRetry={refresh} /> : null}

      {loading ? (
        <LoadingState label="Etki özetiniz hazırlanıyor…" />
      ) : data ? (
        <>
          {data.summary ? <ImpactSummary summary={data.summary} /> : null}
          {data.summaryError ? <ErrorAlert message={data.summaryError} onRetry={refresh} /> : null}
          {data.summaryUnavailable ? (
            <div role="note" className="rounded-2xl border border-dashed border-accent bg-support/60 p-4 text-sm text-deep">
              Puan, önlenen CO₂e ve enerji özeti bu sunucu sürümünde henüz yok. Teslim oluşturabilir ve geçmişinizi
              aşağıdan takip edebilirsiniz.
            </div>
          ) : null}

          {/* Son Teslimler + Puan Defteri */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="space-y-3 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-deep">Son Teslimlerim</h2>
                <Link to="/teslim" className="inline-block py-1.5 text-xs font-semibold text-brand underline hover:text-deep">
                  Tümünü gör / yeni oluştur
                </Link>
              </div>

              {data.deposits.length === 0 ? (
                <EmptyState
                  title="Henüz tesliminiz yok"
                  description="İlk organik atık tesliminizi oluşturup doğrulandığında iklim katkınız burada görünecektir."
                  actionTo="/teslim"
                  actionLabel="İlk Teslimi Oluştur"
                />
              ) : (
                <div className="space-y-2.5">
                  {data.deposits.slice(0, RECENT_COUNT).map((d) => (
                    <article
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-support bg-white p-4 shadow-sm transition hover:border-accent/60 hover:shadow-md"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-deep">{d.wasteType.name}</span>
                          <StatusBadge status={d.status} />
                          {isDemoDeposit(d) ? <DemoBadge /> : null}
                        </div>
                        <p className="mt-1 text-xs text-ink/80">
                          {d.collectionPoint.name} · {formatDateTime(d.createdAt)}
                        </p>
                      </div>

                      <div className="text-right text-xs">
                        <div className="font-semibold text-ink">
                          {d.verifiedWeightKg != null
                            ? formatKg(d.verifiedWeightKg)
                            : `Beyan: ${formatKg(d.declaredWeightKg)}`}
                        </div>
                        {d.status === 'VERIFIED' && d.co2eAvoidedKg != null ? (
                          <div className="font-bold text-brand">{formatCo2e(d.co2eAvoidedKg)} (tahmini)</div>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-deep">Puan Defteri</h2>
              {data.transactions === null ? (
                <EmptyState title="Puan defteri alınamadı" description="Puan hareketleri şu anda görüntülenemiyor." />
              ) : data.transactions.length === 0 ? (
                <EmptyState
                  title="Puan hareketi yok"
                  description="Doğrulanan teslimleriniz için puan hareketleri burada listelenir."
                />
              ) : (
                <ul className="divide-y divide-support rounded-2xl border border-support bg-white shadow-sm">
                  {data.transactions.slice(0, 8).map((tx) => (
                    <li key={tx.id} className="flex items-center justify-between px-4 py-3 text-xs">
                      <div>
                        <div className="font-semibold text-deep">
                          {tx.type === 'EARN' ? 'Teslim Doğrulama' : 'İptal / Düzeltme'}
                        </div>
                        <div className="text-ink/80">{formatDateTime(tx.createdAt)}</div>
                      </div>
                      <span className="rounded-md bg-gold-soft px-2 py-1 font-bold tabular-nums text-gold">
                        {tx.type === 'EARN' ? '+' : '-'}
                        {formatPoints(tx.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** Ana Metrik (en buyuk sayi: onlenen CO2e) ve destekleyici kartlar */
export function ImpactSummary({ summary }: { summary: CitizenSummary }) {
  return (
    <section aria-label="İklim ve puan özeti" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        emphasis
        icon="leaf"
        label="Önlenen Emisyon (Tahmini Potansiyel)"
        value={formatCo2e(summary.co2eAvoidedKg)}
        badge={
          <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
            ANA İKLİM METRİĞİ
          </span>
        }
        hint={`Kaynak: ${summary.methodology.climateSource} · Katsayı sürümü: ${summary.methodology.coefficientVersion}`}
      />

      <StatCard
        icon="award"
        tone="gold"
        label="WASTE Puanı"
        value={formatPoints(summary.pointsBalance)}
        hint="Yalnızca doğrulanmış teslimlerden kazanılır. Puanların parasal değeri yoktur."
      />

      <StatCard
        icon="scale"
        tone="lagoon"
        label="Doğrulanmış Atık"
        value={formatKg(summary.verifiedKg)}
        hint={`Bekleyen teslim sayısı: ${summary.pendingCount}`}
      />

      <StatCard
        icon="zap"
        tone="sprout"
        label="Teorik Biyogaz Enerjisi"
        value={formatKwh(summary.energyKwh)}
        badge={
          <span className="rounded-md bg-support px-2 py-0.5 text-xs font-semibold text-deep">
            Örnek katsayı
          </span>
        }
        hint="Teorik brüt kimyasal enerji potansiyelidir; tesis kayıpları hariçtir."
      />

      <div className="rounded-2xl border border-support bg-support/50 p-4 text-xs leading-relaxed text-ink/80 sm:col-span-2 lg:col-span-3">
        <strong className="font-semibold text-deep">Yöntem ve Sınırlama Notu: </strong>
        {summary.methodology.note}
      </div>
    </section>
  );
}
