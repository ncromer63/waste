import { useEffect, useState, type FormEvent } from 'react';
import { DemoBadge, isDemoDeposit, StatusBadge, WeightSourceBadge, qualityLabel } from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, FieldError, LoadingState } from '../../components/ui/Feedback.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { api } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatKwh, formatPoints } from '../../services/format.ts';
import { parseWeight } from '../../services/validation.ts';
import { estimatePoints } from './estimate.ts';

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
  const [declaredWeight, setDeclaredWeight] = useState('3');
  const [weightError, setWeightError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const { pending: submitting, error: requestError, run } = useSubmit();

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
        `Teslim talebi oluşturuldu (${formatKg(created.declaredWeightKg)} · ${created.wasteType.name}). Görevli tartımı bekleniyor.`,
      );
      setDeclaredWeight('');
      refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-deep">Atık Teslimi Oluştur</h1>
        <p className="mt-1 text-sm text-ink/80">
          Organik atığınızı toplama noktasına götürmeden önce kayıt oluşturun; görevli tartımı sonrası doğrulanır.
        </p>
      </div>

      {/* T-24 zorunlu gida israfi uyarisi */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-xl border border-gold/25 bg-gold-soft p-4 text-sm text-deep"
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
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Teslim Formu */}
          <form
            noValidate
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-support bg-white p-5 shadow-sm lg:col-span-2"
          >
            <h2 className="text-lg font-semibold text-deep">Yeni Teslim Talebi</h2>

            {requestError ? <ErrorAlert message={requestError} /> : null}
            {submitSuccess ? (
              <div role="status" className="rounded-xl border border-brand/30 bg-support p-3 text-sm text-deep">
                {submitSuccess}
              </div>
            ) : null}

            <div>
              <label htmlFor="deposit-waste-type" className="block text-sm font-medium text-deep">
                Atık Türü
              </label>
              <select
                id="deposit-waste-type"
                required
                value={wasteTypeId}
                onChange={(e) => setWasteTypeId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-ink/20 bg-canvas px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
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
                className="mt-1 w-full rounded-xl border border-ink/20 bg-canvas px-3 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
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
                className="mt-1 w-full rounded-xl border border-ink/20 bg-canvas aria-invalid:border-danger px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
              <FieldError id="deposit-weight-error" message={weightError} />
              <p id="deposit-weight-hint" className="mt-1 text-xs text-ink/80">
                0 ile 50 kg arasında girin.
              </p>
            </div>

            {/* T-51 Tahmini Puan Onizlemesi */}
            <div className="rounded-xl border border-dashed border-gold/40 bg-gold-soft/70 p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-ink/80">
                <span>Tahmini Puan (Normal kalite)</span>
                <span className="rounded bg-white px-1.5 py-0.5 text-xs font-semibold text-deep">TAHMİNİ</span>
              </div>
              <div className="mt-1 text-xl font-bold text-gold">
                {estimatedPointsNormal !== null ? `~${formatPoints(estimatedPointsNormal)}` : '—'}
              </div>
              <p className="mt-1 text-xs text-ink/80">
                Kesin puan, görevli tartımı ve kalite doğrulaması sonrası sunucuda hesaplanır. Puanların parasal değeri
                yoktur.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || wasteTypes.length === 0 || points.length === 0}
              className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Gönderiliyor…' : 'Teslim Talebi Oluştur'}
            </button>
          </form>

          {/* Teslim Gecmisi */}
          <section className="space-y-3 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-deep">Teslim Geçmişim ({deposits.length})</h2>
              <button
                type="button"
                onClick={refresh}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-support"
              >
                <Icon name="refresh-cw" className="h-3.5 w-3.5" />
                Yenile
              </button>
            </div>

            {deposits.length === 0 ? (
              <EmptyState
                title="Henüz teslim kaydınız yok"
                description="Soldaki formdan ilk organik atık teslim talebinizi oluşturabilirsiniz."
              />
            ) : (
              <div className="space-y-3">
                {deposits.map((d) => (
                  <article
                    key={d.id}
                    className="rounded-2xl border border-support bg-white p-4 shadow-sm transition hover:border-accent/60 hover:shadow-md"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-deep">{d.wasteType.name}</h3>
                          <StatusBadge status={d.status} />
                          {isDemoDeposit(d) ? <DemoBadge /> : null}
                        </div>
                        <p className="mt-1 text-xs text-ink/80">
                          {d.collectionPoint.name} · {formatDateTime(d.createdAt)}
                        </p>
                      </div>
                      <div className="text-right text-sm">
                        <div className="font-semibold text-ink">
                          Beyan: {formatKg(d.declaredWeightKg)}
                        </div>
                        {d.verifiedWeightKg != null ? (
                          <div className="font-bold text-brand">
                            Doğrulanan: {formatKg(d.verifiedWeightKg)}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {d.status === 'VERIFIED' ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-support pt-3 text-xs">
                        {d.co2eAvoidedKg != null ? (
                          <span className="rounded-md bg-support px-2 py-1 font-semibold text-brand">
                            Önlenen: {formatCo2e(d.co2eAvoidedKg)} (tahmini)
                          </span>
                        ) : null}
                        {d.points != null ? (
                          <span className="rounded-md bg-gold-soft px-2 py-1 font-semibold text-gold">
                            +{formatPoints(d.points)}
                          </span>
                        ) : null}
                        {d.energyKwh != null ? (
                          <span className="rounded-md bg-sprout-soft px-2 py-1 text-sprout">
                            {formatKwh(d.energyKwh)} (örnek katsayı)
                          </span>
                        ) : null}
                        {d.quality ? (
                          <span className="text-ink/80">Kalite: {qualityLabel(d.quality)}</span>
                        ) : null}
                        {d.weightSource ? <WeightSourceBadge source={d.weightSource} /> : null}
                      </div>
                    ) : null}

                    {d.status === 'REJECTED' && d.rejectReason ? (
                      <div className="mt-3 rounded-lg border border-danger/25 bg-danger/5 p-2.5 text-xs text-danger">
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
