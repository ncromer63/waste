import { Link } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { DemoBadge, isDemoDeposit, StatusBadge } from '../../components/ui/Badges.tsx';
import { CountUp } from '../../components/ui/CountUp.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { StatCard } from '../../components/ui/StatCard.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { ApiError, api, errorMessage } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatKwh, formatPoints, formatSignedPoints } from '../../services/format.ts';
import type { CitizenSummary } from '../../services/types.ts';
import { DepositJourney } from '../deposits/DepositJourney.tsx';
import { VerifiedCelebration } from '../deposits/VerifiedCelebration.tsx';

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
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-tight text-deep sm:text-4xl">
              Merhaba{user ? `, ${user.name}` : ''}
            </h1>
            {includesDemo ? <DemoBadge label="DEMO VERİ İÇERİR" /> : null}
          </div>
          <p className="mt-2 text-sm text-ink/80">
            Attığınız her adımın karşılığı burada: puanınız, teslimleriniz ve tahmini iklim katkınız.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/cuzdan"
            className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold text-deep transition hover:bg-support"
          >
            Cüzdan ve Makbuzlar
          </Link>
          <Link
            to="/teslim"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep"
          >
            <Icon name="package-plus" className="h-4 w-4" />
            Yeni teslim oluştur
          </Link>
        </div>
      </div>

      <VerifiedCelebration deposits={data?.deposits ?? null} />

      {error ? <ErrorAlert message={error} onRetry={refresh} /> : null}

      {loading ? (
        <LoadingState label="Etki özetiniz hazırlanıyor…" />
      ) : data ? (
        <>
          {data.summary ? <ImpactSummary summary={data.summary} /> : null}
          {data.summaryError ? <ErrorAlert message={data.summaryError} onRetry={refresh} /> : null}
          {data.summaryUnavailable ? (
            <div
              role="note"
              className="rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-support/50 p-5 text-sm text-deep"
            >
              Puan, önlenen CO₂e ve enerji özeti bu sunucu sürümünde henüz yok. Teslim oluşturabilir ve geçmişinizi
              aşağıdan takip edebilirsiniz.
            </div>
          ) : null}

          {/* Son Teslimler + Puan Defteri */}
          <div className="grid gap-8 lg:grid-cols-3">
            <section className="space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-deep">Son Teslimlerim</h2>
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
                <div className="space-y-3">
                  {data.deposits.slice(0, RECENT_COUNT).map((d) => (
                    <article
                      key={d.id}
                      className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-deep">{d.wasteType.name}</span>
                          <StatusBadge status={d.status} />
                          {isDemoDeposit(d) ? <DemoBadge /> : null}
                        </div>
                        <p className="mt-1 text-xs text-ink/75">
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
                          <div className="font-semibold text-brand">{formatCo2e(d.co2eAvoidedKg)} (tahmini)</div>
                        ) : null}
                      </div>
                      </div>
                      {d.status === 'PENDING' ? <DepositJourney status="PENDING" /> : null}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight text-deep">Puan Defteri</h2>
              {data.transactions === null ? (
                <EmptyState title="Puan defteri alınamadı" description="Puan hareketleri şu anda alınamıyor; sayfa birazdan kendiliğinden yeniden deneyecek." />
              ) : data.transactions.length === 0 ? (
                <EmptyState
                  title="Puan hareketi yok"
                  description="Doğrulanan teslimleriniz için puan hareketleri burada listelenir."
                />
              ) : (
                <ul className="divide-y divide-ink/10 rounded-[var(--radius-card)] border border-ink/10 bg-white shadow-[var(--shadow-card)]">
                  {data.transactions.slice(0, 8).map((tx) => (
                    <li key={tx.id} className="flex items-center justify-between px-5 py-3.5 text-xs">
                      <div>
                        <div className="font-semibold text-deep">
                          {tx.type === 'EARN' ? 'Teslim Doğrulama' : 'İptal / Düzeltme'}
                        </div>
                        <div className="text-ink/75">{formatDateTime(tx.createdAt)}</div>
                      </div>
                      <span className="rounded-full bg-gold-soft px-2.5 py-1 font-semibold text-gold tabular-nums">
                        {formatSignedPoints(tx.type === 'EARN' ? tx.amount : -Math.abs(tx.amount))}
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
    <section aria-label="İklim ve puan özeti" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <StatCard
        emphasis
        icon="leaf"
        label="Önlenen Emisyon (Tahmini Potansiyel)"
        value={<CountUp value={summary.co2eAvoidedKg} format={formatCo2e} />}
        badge={
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-brand">
            ANA İKLİM METRİĞİ
          </span>
        }
        hint={`Kaynak: ${summary.methodology.climateSource} · Katsayı sürümü: ${summary.methodology.coefficientVersion}`}
      />

      <StatCard
        icon="award"
        tone="gold"
        label="WASTE Puanı"
        value={<CountUp value={summary.pointsBalance} format={formatPoints} />}
        hint="Yalnızca doğrulanmış teslimlerden kazanılır. Puanların parasal değeri yoktur."
      />

      <StatCard
        icon="scale"
        tone="lagoon"
        label="Doğrulanmış Atık"
        value={<CountUp value={summary.verifiedKg} format={formatKg} />}
        hint={`Bekleyen teslim sayısı: ${summary.pendingCount}`}
      />

      <StatCard
        icon="zap"
        tone="sprout"
        label="Teorik Biyogaz Enerjisi"
        value={<CountUp value={summary.energyKwh} format={formatKwh} />}
        badge={
          <span className="rounded-full bg-support px-2.5 py-0.5 text-xs font-medium text-deep">
            Örnek katsayı
          </span>
        }
        hint="Teorik brüt kimyasal enerji potansiyelidir; tesis kayıpları hariçtir."
      />

      <div className="rounded-[var(--radius-card)] border border-ink/10 bg-support/50 p-5 text-xs leading-relaxed text-ink/80 sm:col-span-2 lg:col-span-1">
        <strong className="font-semibold text-deep">Yöntem ve Sınırlama Notu: </strong>
        {summary.methodology.note}
      </div>
    </section>
  );
}
