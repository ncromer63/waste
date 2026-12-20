import { useEffect, useState, type FormEvent } from 'react';
import { DemoBadge, isDemoDeposit, StatusBadge, WeightSourceBadge, qualityLabel } from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, FieldError, LoadingState } from '../../components/ui/Feedback.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useReveal } from '../../hooks/useReveal.ts';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { api } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatKwh, formatPoints } from '../../services/format.ts';
import type { Deposit } from '../../services/types.ts';
import { parseWeight } from '../../services/validation.ts';
import { DepositJourney } from './DepositJourney.tsx';
import { VerifiedCelebration } from './VerifiedCelebration.tsx';
import { estimatePoints } from './estimate.ts';

const POLL_MS = 5000;
const QUICK_WEIGHTS = ['1', '2', '3', '5'];

/** Bilinmeyen atik turu genel yaprak ikonuyla gosterilir. */
const WASTE_ICONS: Record<string, IconName> = {
  SEBZE_MEYVE: 'apple',
  KAHVE_POSASI: 'coffee',
  UYGUN_YEMEK: 'utensils',
};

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
  const [wasteTypes, points, deposits, limits] = await Promise.all([
    api.wasteTypes(),
    api.collectionPoints(),
    api.myDeposits(100),
    // Sinir bilgisi yardimcidir; alinamazsa form yine acilir.
    api.myLimits().catch(() => null),
  ]);
  return { wasteTypes, points, deposits, limits };
}

export function DepositPage() {
  const { data, error: loadError, loading, refresh } = useResource(loadDepositPage, POLL_MS);
  const { wasteTypes, points, deposits, limits } = data ?? { wasteTypes: [], points: [], deposits: [], limits: null };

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

      <VerifiedCelebration deposits={data?.deposits ?? null} />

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
              <fieldset>
                <legend className="text-sm font-medium text-deep">Ne getiriyorsunuz?</legend>
                <div className="mt-1.5 grid gap-2">
                  {wasteTypes.map((wt) => (
                    <label
                      key={wt.id}
                      className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand ${
                        wasteTypeId === wt.id
                          ? 'border-brand bg-support'
                          : 'border-ink/15 bg-canvas hover:border-brand/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="deposit-waste-type"
                        value={wt.id}
                        checked={wasteTypeId === wt.id}
                        onChange={() => setWasteTypeId(wt.id)}
                        className="sr-only"
                      />
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                          wasteTypeId === wt.id ? 'bg-brand text-white' : 'bg-white text-brand'
                        }`}>
                        <Icon name={WASTE_ICONS[wt.code] ?? 'leaf'} className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1 font-medium text-deep">{wt.name}</span>
                      <span className="shrink-0 text-xs font-semibold text-gold">{wt.pointFactor} WP/kg</span>
                    </label>
                  ))}
                </div>
              </fieldset>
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
              <div role="group" aria-label="Hazır ağırlıklar" className="mt-2 grid grid-cols-4 gap-2">
                {QUICK_WEIGHTS.map((kg) => (
                  <button
                    key={kg}
                    type="button"
                    aria-pressed={declaredWeight === kg}
                    onClick={() => {
                      setDeclaredWeight(kg);
                      setWeightError(null);
                    }}
                    className={`min-h-11 rounded-2xl border text-sm font-semibold transition ${
                      declaredWeight === kg
                        ? 'border-brand bg-brand text-white'
                        : 'border-ink/15 bg-white text-deep hover:border-brand/40 hover:bg-support'
                    }`}
                  >
                    {kg} kg
                  </button>
                ))}
              </div>
              <FieldError id="deposit-weight-error" message={weightError} />
              <p id="deposit-weight-hint" className="mt-1 text-xs text-ink/75">
                0’dan büyük, en fazla 50 kg girin.
              </p>
            </div>

            {limits ? (
              <p className="flex items-start gap-2 text-xs text-ink/80">
                <Icon name="info" className="mt-px h-4 w-4 text-lagoon" />
                <span>
                  Bugün {limits.day.deposits} / {limits.day.maxDeposits} teslim · puan kazandıran{' '}
                  {formatKg(limits.day.usedKg)} / {formatKg(limits.day.maxKg)} kullanıldı
                </span>
              </p>
            ) : null}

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

            {wasteTypes.length === 0 || points.length === 0 ? (
              <p role="status" className="text-sm font-medium text-deep">
                {wasteTypes.length === 0
                  ? 'Şu anda kabul edilen atık türü yok. Lütfen daha sonra tekrar deneyin.'
                  : 'Şu anda kullanılabilir toplama noktası yok. Lütfen daha sonra tekrar deneyin.'}
              </p>
            ) : null}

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

                    {d.status === 'PENDING' ? <DepositJourney status="PENDING" /> : null}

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
