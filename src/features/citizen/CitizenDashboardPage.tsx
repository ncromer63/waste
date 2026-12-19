import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { DemoBadge, StatusBadge } from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, LoadingState, UnauthorizedState } from '../../components/ui/Feedback.tsx';
import { StatCard } from '../../components/ui/StatCard.tsx';
import { ApiError, api } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatKwh, formatPoints } from '../../services/format.ts';
import type { CitizenSummary, Deposit, PointTransaction } from '../../services/types.ts';

export function CitizenDashboardPage() {
  const { user, loading: authLoading, mode } = useAuth();

  const [summary, setSummary] = useState<CitizenSummary | null>(null);
  const [summaryUnavailable, setSummaryUnavailable] = useState(false);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSummaryUnavailable(false);
    const [sumRes, depRes, txRes] = await Promise.allSettled([
      api.citizenSummary(),
      api.myDeposits(5),
      api.pointTransactions(),
    ]);

    if (depRes.status === 'fulfilled') {
      setDeposits(depRes.value);
    } else {
      const err: unknown = depRes.reason;
      setError(err instanceof ApiError ? err.message : 'Teslim geçmişi yüklenemedi.');
    }

    if (sumRes.status === 'fulfilled') {
      setSummary(sumRes.value);
    } else {
      setSummary(null);
      const err: unknown = sumRes.reason;
      if (err instanceof ApiError && err.status === 404) {
        setSummaryUnavailable(true);
      } else if (depRes.status === 'fulfilled') {
        setError(err instanceof ApiError ? err.message : 'Vatandaş özeti yüklenemedi.');
      }
    }

    if (txRes.status === 'fulfilled') {
      setTransactions(txRes.value);
    } else {
      setTransactions([]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === 'CITIZEN') {
      void loadData();
    }
  }, [authLoading, user, loadData]);

  if (authLoading) return <LoadingState label="Oturum kontrol ediliyor…" />;
  if (!user || user.role !== 'CITIZEN') {
    return <UnauthorizedState requiredRole="Vatandaş (CITIZEN)" currentRole={user?.role ?? null} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-deep">Merhaba, {user.name}</h1>
            {mode === 'demo' ? <DemoBadge /> : null}
          </div>
          <p className="mt-1 text-sm text-ink/75">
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

      {error ? <ErrorAlert message={error} onRetry={() => void loadData()} /> : null}

      {loading ? (
        <LoadingState label="Etki özetiniz hazırlanıyor…" />
      ) : (
        <>
          {summary ? (
            /* Ana Metrik (en buyuk sayi: onlenen CO2e) ve destekleyici kartlar */
            <section aria-label="İklim ve puan özeti" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                emphasis
                label="Önlenen Emisyon (Tahmini Potansiyel)"
                value={formatCo2e(summary.co2eAvoidedKg)}
                badge={
                  <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                    ANA İKLİM METRİĞİ
                  </span>
                }
                hint={`Kaynak: ${summary.methodology.climateSource} · Katsayı sürümü: ${summary.methodology.coefficientVersion}`}
              />

              <StatCard
                label="WASTE Puanı"
                value={formatPoints(summary.pointsBalance)}
                hint="Yalnızca doğrulanmış teslimlerden kazanılır. Puanların parasal değeri yoktur."
              />

              <StatCard
                label="Doğrulanmış Atık"
                value={formatKg(summary.verifiedKg)}
                hint={`Bekleyen teslim sayısı: ${summary.pendingCount}`}
              />

              <StatCard
                label="Teorik Biyogaz Enerjisi"
                value={formatKwh(summary.energyKwh)}
                badge={
                  <span className="rounded-md bg-support px-2 py-0.5 text-[11px] font-semibold text-deep">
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
          ) : summaryUnavailable ? (
            <div role="note" className="rounded-2xl border border-dashed border-accent bg-support/60 p-4 text-sm text-deep">
              <strong>V1 Modu:</strong> Puan, önlenen CO₂e ve enerji özet uçları backend tarafında V2 sürümünde
              etkinleştirilecektir. Teslim oluşturma ve geçmişinizi aşağıdan takip edebilirsiniz.
            </div>
          ) : null}

          {/* Son Teslimler + Puan Defteri */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="space-y-3 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-deep">Son Teslimlerim</h2>
                <Link to="/teslim" className="text-xs font-semibold text-brand underline hover:text-deep">
                  Tümünü gör / yeni oluştur
                </Link>
              </div>

              {deposits.length === 0 ? (
                <EmptyState
                  title="Henüz tesliminiz yok"
                  description="İlk organik atık tesliminizi oluşturup doğrulandığında iklim katkınız burada görünecektir."
                  actionTo="/teslim"
                  actionLabel="İlk Teslimi Oluştur"
                />
              ) : (
                <div className="space-y-2.5">
                  {deposits.map((d) => (
                    <article
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-support bg-white p-4 shadow-sm"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-deep">{d.wasteType.name}</span>
                          <StatusBadge status={d.status} />
                          {d.isDemo ? <DemoBadge /> : null}
                        </div>
                        <p className="mt-1 text-xs text-ink/70">
                          {d.collectionPoint.name} · {formatDateTime(d.createdAt)}
                        </p>
                      </div>

                      <div className="text-right text-xs">
                        <div className="font-semibold text-ink">
                          {d.verifiedWeightKg !== null
                            ? formatKg(d.verifiedWeightKg)
                            : `Beyan: ${formatKg(d.declaredWeightKg)}`}
                        </div>
                        {d.co2eAvoidedKg !== null ? (
                          <div className="font-bold text-brand">{formatCo2e(d.co2eAvoidedKg)}</div>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-deep">Puan Defteri</h2>
              {transactions.length === 0 ? (
                <EmptyState
                  title="Puan hareketi yok"
                  description="Doğrulanan teslimleriniz için puan hareketleri burada listelenir."
                />
              ) : (
                <ul className="divide-y divide-support rounded-2xl border border-support bg-white shadow-sm">
                  {transactions.slice(0, 8).map((tx) => (
                    <li key={tx.id} className="flex items-center justify-between px-4 py-3 text-xs">
                      <div>
                        <div className="font-semibold text-deep">
                          {tx.type === 'EARN' ? 'Teslim Doğrulama' : 'İptal / Düzeltme'}
                        </div>
                        <div className="text-ink/65">{formatDateTime(tx.createdAt)}</div>
                      </div>
                      <span className="font-bold text-brand">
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
      )}
    </div>
  );
}
