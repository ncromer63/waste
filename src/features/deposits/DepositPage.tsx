import { useEffect, useState, type FormEvent } from 'react';
import { DemoBadge, isDemoDeposit, StatusBadge, WeightSourceBadge, qualityLabel } from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, FieldError, LoadingState } from '../../components/ui/Feedback.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useReveal } from '../../hooks/useReveal.ts';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { api } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatKwh, formatPoints } from '../../services/format.ts';
import type { Deposit } from '../../services/types.ts';
import { parseWeight } from '../../services/validation.ts';
import { estimatePoints } from './estimate.ts';

/** Sunucu capped isaretlediyse puan siniri bilgisi; hesap sunucudadir. */
export function CappedNotice({ deposit }: { deposit: Deposit }) {
  if (!deposit.capped) return null;
  return (
    <div role="note" className="mt-3 rounded-2xl border border-accent/40 bg-support p-3 text-xs text-deep">
      <strong>Günlük/haftalık/aylık puan sınırına ulaştınız.</strong> Bu teslim kaydedildi ve iklim etkisine sayıldı
      {deposit.pointedKg != null ? ` (puanlanan: ${formatKg(deposit.pointedKg)})` : ''}; sınırın üstündeki kısım puan
      kazandırmaz.
    </div>
  );
}

async function loadDepositPage() {
  const [wasteTypes, points, deposits] = await Promise.all([
    api.wasteTypes(),
    api.collectionPoints(),
    api.myDeposits(100),
  ]);
  return { wasteTypes, points, deposits };
}

export function DepositPage() {
  const { data, error: loadError, loading, refresh } = useResource(loadDepositPage);
  const { wasteTypes, points, deposits } = data ?? { wasteTypes: [], points: [], deposits: [] };

  const [wasteTypeId, setWasteTypeId] = useState('');
  const [collectionPointId, setCollectionPointId] = useState('');
  const [declaredWeight, setDeclaredWeight] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const { pending: submitting, error: requestError, run } = useSubmit();

  const resultRef = useReveal<HTMLDivElement>(submitSuccess ?? requestError);

  useEffect(() => {
    if (!data) return;
    setWasteTypeId((prev) => prev || data.wasteTypes[0]?.id || '');
    setCollectionPointId((prev) => prev || data.points[0]?.id || '');
  }, [data]);

  const selectedWasteType = wasteTypes.find((w) => w.id === wasteTypeId);
  const weight = parseWeight(declaredWeight);
  const estimatedPointsNormal =
    selectedWasteType && weight.ok ? estimatePoints(weight.value, selectedWasteType.pointFactor) : null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitSuccess(null);
    setWeightError(weight.ok ? null : weight.error);
    if (!weight.ok) {
      document.getElementById('deposit-weight')?.focus();
      return;
    }
    const input = { wasteTypeId, collectionPointId, declaredWeightKg: weight.value };
    void run(async () => {
      const created = await api.createDeposit(input);
      setSubmitSuccess(
        `Teslim talebi oluşturuldu (${formatKg(created.declaredWeightKg)} · ${created.wasteType.name}). Görevli tartımı bekleniyor.` +
          (created.capped ? ' Puan sınırına ulaştınız; bu teslim puan kazandırmayabilir.' : ''),
      );
      setDeclaredWeight('');
      refresh();
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-deep sm:text-4xl">Atık Teslimi Oluştur</h1>
        <p className="mt-2 text-sm text-ink/80">
          Organik atığınızı toplama noktasına götürmeden önce kayıt oluşturun; görevli tartımı sonrası doğrulanır.
        </p>
      </div>

      {/* T-24 zorunlu gida israfi uyarisi */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-[var(--radius-card)] border border-gold/25 bg-gold-soft p-5 text-sm text-deep"
      >
        <Icon name="info" className="mt-0.5 h-5 w-5 text-gold" />
        <p>
          <strong className="font-semibold">Önemli Hatırlatma: </strong>
          Yenilebilir gıdayı atık olarak teslim etmeyin. Yalnızca tüketilemeyecek organik gıda atıkları (kabuk, posa,
          uygun yemek artığı) kabul edilir.
        </p>
      </div>

      {loadError ? <ErrorAlert message={loadError} onRetry={refresh} /> : null}

      {loading ? (
        <LoadingState />
      ) : data ? (
        <div className="grid gap-8 lg:grid-cols-5">
          {/* Teslim Formu */}
          <form
            noValidate
            onSubmit={handleSubmit}
            className="space-y-5 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-2"
          >
            <h2 className="text-xl font-semibold tracking-tight text-deep">Yeni Teslim Talebi</h2>

            <div ref={resultRef} tabIndex={-1} className="outline-none empty:hidden">
              {requestError ? <ErrorAlert message={requestError} /> : null}
              {submitSuccess ? (
                <div role="status" className="rounded-2xl border border-brand/25 bg-support p-3.5 text-sm text-deep">
                  {submitSuccess}
                </div>
              ) : null}
            </div>

            <div>
              <label htmlFor="deposit-waste-type" className="block text-sm font-medium text-deep">
                Atık Türü
              </label>
              <select
                id="deposit-waste-type"
                required
                value={wasteTypeId}
                onChange={(e) => setWasteTypeId(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {wasteTypes.map((wt) => (
                  <option key={wt.id} value={wt.id}>
                    {wt.name} ({wt.pointFactor} WP/kg)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="deposit-point" className="block text-sm font-medium text-deep">
                Toplama Noktası
              </label>
              <select
                id="deposit-point"
                required
                value={collectionPointId}
                onChange={(e) => setCollectionPointId(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {points.map((cp) => (
                  <option key={cp.id} value={cp.id}>
                    {cp.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="deposit-weight" className="block text-sm font-medium text-deep">
                Tahmini Ağırlık (kg)
              </label>
              <input
                id="deposit-weight"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={declaredWeight}
                onChange={(e) => {
                  setDeclaredWeight(e.target.value);
                  setWeightError(null);
                }}
                aria-invalid={weightError !== null}
                aria-describedby={weightError ? 'deposit-weight-error deposit-weight-hint' : 'deposit-weight-hint'}
                placeholder="Örn. 2,85"
                className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas aria-invalid:border-danger px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
              <FieldError id="deposit-weight-error" message={weightError} />
              <p id="deposit-weight-hint" className="mt-1 text-xs text-ink/75">
                0 ile 50 kg arasında girin.
              </p>
            </div>

            {/* T-51 Tahmini Puan Onizlemesi */}
            <div className="rounded-2xl border border-dashed border-gold/40 bg-gold-soft/70 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-ink/75">
                <span>Tahmini Puan (Normal kalite)</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-deep">TAHMİNİ</span>
              </div>
              <div className="mt-1.5 text-2xl font-semibold tracking-tight text-gold">
                {estimatedPointsNormal !== null ? `~${formatPoints(estimatedPointsNormal)}` : '—'}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink/75">
                Kesin puan, görevli tartımı ve kalite doğrulaması sonrası sunucuda hesaplanır. Puanların parasal değeri
                yoktur.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || wasteTypes.length === 0 || points.length === 0}
              className="w-full rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Gönderiliyor…' : 'Teslim Talebi Oluştur'}
            </button>
          </form>

          {/* Teslim Gecmisi */}
          <section className="space-y-4 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight text-deep">Teslim Geçmişim ({deposits.length})</h2>
              <button
                type="button"
                onClick={refresh}
                className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-1.5 text-xs font-medium text-deep transition hover:bg-support"
              >
                <Icon name="refresh-cw" className="h-3.5 w-3.5" />
                Yenile
              </button>
            </div>

            {deposits.length === 0 ? (
              <EmptyState
                title="Henüz teslim kaydınız yok"
                description="İlk teslim kaydınızı bu sayfadaki formdan oluşturabilirsiniz."
              />
            ) : (
              <div className="space-y-3">
                {deposits.map((d) => (
                  <article
                    key={d.id}
                    className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-deep">{d.wasteType.name}</h3>
                          <StatusBadge status={d.status} />
                          {isDemoDeposit(d) ? <DemoBadge /> : null}
                        </div>
                        <p className="mt-1 text-xs text-ink/75">
                          {d.collectionPoint.name} · {formatDateTime(d.createdAt)}
                        </p>
                      </div>
                      <div className="text-right text-sm">
                        <div className="font-medium text-ink">Beyan: {formatKg(d.declaredWeightKg)}</div>
                        {d.verifiedWeightKg != null ? (
                          <div className="font-semibold text-brand">Doğrulanan: {formatKg(d.verifiedWeightKg)}</div>
                        ) : null}
                      </div>
                    </div>

                    {d.status === 'VERIFIED' ? (
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-3 text-xs">
                        {d.co2eAvoidedKg != null ? (
                          <span className="rounded-full bg-support px-2.5 py-1 font-semibold text-brand">
                            Önlenen: {formatCo2e(d.co2eAvoidedKg)} (tahmini)
                          </span>
                        ) : null}
                        {d.points != null ? (
                          <span className="rounded-full bg-gold-soft px-2.5 py-1 font-semibold text-gold">
                            +{formatPoints(d.points)}
                          </span>
                        ) : null}
                        {d.energyKwh != null ? (
                          <span className="rounded-full bg-sprout-soft px-2.5 py-1 text-sprout">
                            {formatKwh(d.energyKwh)} (örnek katsayı)
                          </span>
                        ) : null}
                        {d.quality ? <span className="text-ink/75">Kalite: {qualityLabel(d.quality)}</span> : null}
                        {d.weightSource ? <WeightSourceBadge source={d.weightSource} /> : null}
                      </div>
                    ) : null}

                    <CappedNotice deposit={d} />

                    {d.status === 'REJECTED' && d.rejectReason ? (
                      <div className="mt-3 rounded-2xl border border-danger/20 bg-danger/5 p-3 text-xs text-danger">
                        <strong>Ret gerekçesi:</strong> {d.rejectReason}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
