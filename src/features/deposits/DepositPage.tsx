import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../app/AuthContext.tsx';
import { DemoBadge, StatusBadge, WeightSourceBadge, qualityLabel } from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, LoadingState, UnauthorizedState } from '../../components/ui/Feedback.tsx';
import { ApiError, api } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatKwh, formatPoints } from '../../services/format.ts';
import type { CollectionPoint, Deposit, WasteType } from '../../services/types.ts';

export function DepositPage() {
  const { user, loading: authLoading } = useAuth();

  const [wasteTypes, setWasteTypes] = useState<WasteType[]>([]);
  const [points, setPoints] = useState<CollectionPoint[]>([]);
  const [deposits, setDeposits] = useState<Deposit[]>([]);

  const [wasteTypeId, setWasteTypeId] = useState('');
  const [collectionPointId, setCollectionPointId] = useState('');
  const [declaredWeight, setDeclaredWeight] = useState('3');

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [typesRes, pointsRes, depositsRes] = await Promise.all([
        api.wasteTypes(),
        api.collectionPoints(),
        api.myDeposits(20),
      ]);
      setWasteTypes(typesRes);
      setPoints(pointsRes);
      setDeposits(depositsRes);
      setWasteTypeId((prev) => prev || typesRes[0]?.id || '');
      setCollectionPointId((prev) => prev || pointsRes[0]?.id || '');
    } catch (err: unknown) {
      setLoadError(err instanceof ApiError ? err.message : 'Teslim verileri alınamadı.');
    } finally {
      setLoading(false);
    }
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

  const selectedWasteType = wasteTypes.find((w) => w.id === wasteTypeId);
  const parsedWeight = Number(declaredWeight.replace(',', '.'));
  const validWeight = Number.isFinite(parsedWeight) && parsedWeight > 0 && parsedWeight <= 50;
  // T-51: Sunucudan gelen pointFactor ile yalnizca tahmini onizleme (kesin puan dogrulamada sunucudan gelir).
  const estimatedPointsNormal =
    selectedWasteType && validWeight ? Math.floor(parsedWeight * selectedWasteType.pointFactor) : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!validWeight) {
      setSubmitError('Tahmini ağırlık 0 ile 50 kg arasında olmalıdır.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createDeposit({
        wasteTypeId,
        collectionPointId,
        declaredWeightKg: parsedWeight,
      });
      setDeposits((prev) => [created, ...prev]);
      setSubmitSuccess(
        `Teslim talebi oluşturuldu (${formatKg(created.declaredWeightKg)} · ${created.wasteType.name}). Görevli tartımı bekleniyor.`,
      );
      setDeclaredWeight('');
    } catch (err: unknown) {
      setSubmitError(err instanceof ApiError ? err.message : 'Teslim kaydı oluşturulamadı.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-deep">Atık Teslimi Oluştur</h1>
        <p className="mt-1 text-sm text-ink/75">
          Organik atığınızı toplama noktasına götürmeden önce kayıt oluşturun; görevli tartımı sonrası doğrulanır.
        </p>
      </div>

      {/* T-24 zorunlu gida israfi uyarisi */}
      <div
        role="note"
        className="rounded-xl border border-brand/30 bg-support p-4 text-sm text-deep"
      >
        <strong className="font-semibold">Önemli Hatırlatma: </strong>
        Yenilebilir gıdayı atık olarak teslim etmeyin. Yalnızca tüketilemeyecek organik gıda atıkları (kabuk, posa,
        uygun yemek artığı) kabul edilir.
      </div>

      {loadError ? <ErrorAlert message={loadError} onRetry={() => void loadData()} /> : null}

      {loading ? (
        <LoadingState />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Teslim Formu */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="space-y-4 rounded-2xl border border-support bg-white p-5 shadow-sm lg:col-span-2"
          >
            <h2 className="text-lg font-semibold text-deep">Yeni Teslim Talebi</h2>

            {submitError ? <ErrorAlert message={submitError} /> : null}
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
                type="number"
                step="0.1"
                min="0.1"
                max="50"
                required
                value={declaredWeight}
                onChange={(e) => setDeclaredWeight(e.target.value)}
                placeholder="Örn. 3,0"
                className="mt-1 w-full rounded-xl border border-ink/20 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
              <p className="mt-1 text-xs text-ink/65">0 ile 50 kg arasında girin.</p>
            </div>

            {/* T-51 Tahmini Puan Onizlemesi */}
            <div className="rounded-xl border border-dashed border-accent bg-support/60 p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-ink/75">
                <span>Tahmini Puan (Normal kalite)</span>
                <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-deep">TAHMİNİ</span>
              </div>
              <div className="mt-1 text-xl font-bold text-brand">
                {estimatedPointsNormal !== null ? `~${formatPoints(estimatedPointsNormal)}` : '—'}
              </div>
              <p className="mt-1 text-[11px] text-ink/70">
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
                onClick={() => void loadData()}
                className="rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-support"
              >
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
                    className="rounded-2xl border border-support bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-deep">{d.wasteType.name}</h3>
                          <StatusBadge status={d.status} />
                          {d.isDemo ? <DemoBadge /> : null}
                        </div>
                        <p className="mt-1 text-xs text-ink/70">
                          {d.collectionPoint.name} · {formatDateTime(d.createdAt)}
                        </p>
                      </div>
                      <div className="text-right text-sm">
                        <div className="font-semibold text-ink">
                          Beyan: {formatKg(d.declaredWeightKg)}
                        </div>
                        {d.verifiedWeightKg !== null ? (
                          <div className="font-bold text-brand">
                            Doğrulanan: {formatKg(d.verifiedWeightKg)}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {d.status === 'VERIFIED' ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-support pt-3 text-xs">
                        {d.co2eAvoidedKg !== null ? (
                          <span className="rounded-md bg-support px-2 py-1 font-semibold text-brand">
                            Önlenen: {formatCo2e(d.co2eAvoidedKg)} (tahmini)
                          </span>
                        ) : null}
                        {d.points !== null ? (
                          <span className="rounded-md bg-canvas px-2 py-1 font-semibold text-deep">
                            +{formatPoints(d.points)}
                          </span>
                        ) : null}
                        {d.energyKwh !== null ? (
                          <span className="rounded-md bg-canvas px-2 py-1 text-ink/80">
                            {formatKwh(d.energyKwh)} (örnek katsayı)
                          </span>
                        ) : null}
                        {d.quality ? (
                          <span className="text-ink/70">Kalite: {qualityLabel(d.quality)}</span>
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
      )}
    </div>
  );
}
