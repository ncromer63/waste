import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../app/AuthContext.tsx';
import { DemoBadge, StatusBadge, WeightSourceBadge, qualityLabel } from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, LoadingState, UnauthorizedState } from '../../components/ui/Feedback.tsx';
import { ApiError, api } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatPoints } from '../../services/format.ts';
import type { Deposit, DepositStatus, Quality, WeightSource } from '../../services/types.ts';

type FilterStatus = DepositStatus | 'ALL';

interface VerifyDraft {
  weight: string;
  quality: Quality;
  weightSource: WeightSource;
  notes: string;
  rejectReason: string;
}

export function OperatorPage() {
  const { user, loading: authLoading } = useAuth();

  const [filter, setFilter] = useState<FilterStatus>('PENDING');
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<'verify' | 'reject' | null>(null);
  const [draft, setDraft] = useState<VerifyDraft>({
    weight: '',
    quality: 'good',
    weightSource: 'MANUAL',
    notes: '',
    rejectReason: '',
  });
  const [actionBusy, setActionBusy] = useState(false);
  const [scaleBusy, setScaleBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadDeposits = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await api.operatorDeposits(filter === 'ALL' ? undefined : filter);
      setDeposits(list);
    } catch (err: unknown) {
      setLoadError(err instanceof ApiError ? err.message : 'Görevli teslim listesi alınamadı.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    if (!authLoading && (user?.role === 'OPERATOR' || user?.role === 'ADMIN')) {
      void loadDeposits();
    }
  }, [authLoading, user, loadDeposits]);

  if (authLoading) return <LoadingState label="Oturum kontrol ediliyor…" />;
  if (!user || (user.role !== 'OPERATOR' && user.role !== 'ADMIN')) {
    return <UnauthorizedState requiredRole="Görevli (OPERATOR) veya Yönetici (ADMIN)" currentRole={user?.role ?? null} />;
  }

  function openVerify(deposit: Deposit) {
    setActiveId(deposit.id);
    setActiveAction('verify');
    setActionError(null);
    setActionSuccess(null);
    setDraft({
      weight: String(deposit.declaredWeightKg),
      quality: 'good',
      weightSource: 'MANUAL',
      notes: '',
      rejectReason: '',
    });
  }

  function openReject(deposit: Deposit) {
    setActiveId(deposit.id);
    setActiveAction('reject');
    setActionError(null);
    setActionSuccess(null);
    setDraft({
      weight: String(deposit.declaredWeightKg),
      quality: 'normal',
      weightSource: 'MANUAL',
      notes: '',
      rejectReason: '',
    });
  }

  async function handleReadScale(pointId: string) {
    if (scaleBusy) return;
    setScaleBusy(true);
    setActionError(null);
    try {
      const reading = await api.latestScaleReading(pointId);
      setDraft((prev) => ({
        ...prev,
        weight: String(reading.weightKg),
        weightSource: 'SCALE',
      }));
    } catch (err: unknown) {
      setActionError(err instanceof ApiError ? err.message : 'Tartı okuması alınamadı.');
    } finally {
      setScaleBusy(false);
    }
  }

  async function submitVerify(depositId: string) {
    if (actionBusy) return;
    setActionError(null);
    setActionSuccess(null);

    const parsedWeight = Number(draft.weight.replace(',', '.'));
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0 || parsedWeight > 50) {
      setActionError('Gerçek ağırlık 0 ile 50 kg arasında olmalıdır.');
      return;
    }

    setActionBusy(true);
    try {
      const updated = await api.verifyDeposit(depositId, {
        verifiedWeightKg: parsedWeight,
        quality: draft.quality,
        weightSource: draft.weightSource,
        notes: draft.notes.trim() || undefined,
      });
      const summaryParts = [
        formatKg(updated.verifiedWeightKg ?? parsedWeight),
        updated.points !== null ? formatPoints(updated.points) : null,
        updated.co2eAvoidedKg !== null ? formatCo2e(updated.co2eAvoidedKg) : null,
      ].filter((part): part is string => part !== null);
      setActionSuccess(`Teslim doğrulandı: ${summaryParts.join(' · ')}`);
      setActiveId(null);
      setActiveAction(null);
      await loadDeposits();
    } catch (err: unknown) {
      setActionError(err instanceof ApiError ? err.message : 'Doğrulama işlemi başarısız.');
    } finally {
      setActionBusy(false);
    }
  }

  async function submitReject(depositId: string) {
    if (actionBusy) return;
    setActionError(null);
    setActionSuccess(null);

    const reason = draft.rejectReason.trim();
    if (reason.length < 3) {
      setActionError('Ret gerekçesi en az 3 karakter olmalıdır.');
      return;
    }

    setActionBusy(true);
    try {
      await api.rejectDeposit(depositId, { reason });
      setActionSuccess('Teslim gerekçeli olarak reddedildi (puan: 0 WP).');
      setActiveId(null);
      setActiveAction(null);
      await loadDeposits();
    } catch (err: unknown) {
      setActionError(err instanceof ApiError ? err.message : 'Reddetme işlemi başarısız.');
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-deep">Görevli Doğrulama Paneli</h1>
          <p className="mt-1 text-sm text-ink/75">
            Toplama noktasındaki bekleyen atık teslimlerini tartın, kalite seçin ve doğrulayın veya gerekçeyle reddedin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Durum filtresi">
          {(
            [
              { key: 'PENDING', label: 'Bekleyenler' },
              { key: 'VERIFIED', label: 'Doğrulananlar' },
              { key: 'REJECTED', label: 'Reddedilenler' },
              { key: 'ALL', label: 'Tümü' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === item.key
                  ? 'bg-brand text-white'
                  : 'border border-ink/15 bg-white text-ink hover:bg-support'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {actionSuccess ? (
        <div role="status" className="rounded-xl border border-brand/30 bg-support p-4 text-sm font-medium text-deep">
          {actionSuccess}
        </div>
      ) : null}
      {actionError ? <ErrorAlert message={actionError} /> : null}
      {loadError ? <ErrorAlert message={loadError} onRetry={() => void loadDeposits()} /> : null}

      {loading ? (
        <LoadingState label="Teslim kayıtları yükleniyor…" />
      ) : deposits.length === 0 ? (
        <EmptyState
          title="Bu filtrede teslim kaydı yok"
          description="Yeni vatandaş teslimleri geldiğinde burada görünecektir."
        />
      ) : (
        <div className="space-y-4">
          {deposits.map((d) => {
            const isEditing = activeId === d.id;
            return (
              <article key={d.id} className="rounded-2xl border border-support bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-deep">{d.wasteType.name}</h2>
                      <StatusBadge status={d.status} />
                      {d.isDemo ? <DemoBadge /> : null}
                    </div>
                    <p className="mt-1 text-xs text-ink/70">
                      Kayıt: <code>{d.id}</code> · {d.collectionPoint.name} · {formatDateTime(d.createdAt)}
                    </p>
                  </div>

                  <div className="text-right text-sm">
                    <div className="font-medium text-ink">Beyan: {formatKg(d.declaredWeightKg)}</div>
                    {d.verifiedWeightKg !== null ? (
                      <div className="font-bold text-brand">Tartım: {formatKg(d.verifiedWeightKg)}</div>
                    ) : null}
                  </div>
                </div>

                {d.status === 'PENDING' && !isEditing ? (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-support pt-4">
                    <button
                      type="button"
                      onClick={() => openVerify(d)}
                      className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-deep"
                    >
                      Tart ve Doğrula
                    </button>
                    <button
                      type="button"
                      onClick={() => openReject(d)}
                      className="rounded-xl border border-danger/35 bg-white px-4 py-2 text-sm font-semibold text-danger transition hover:bg-danger/5"
                    >
                      Gerekçeyle Reddet
                    </button>
                  </div>
                ) : null}

                {/* Dogrulama Formu */}
                {isEditing && activeAction === 'verify' ? (
                  <div className="mt-4 space-y-4 rounded-xl border border-brand/25 bg-support/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-deep">Doğrulama Bilgileri</h3>
                      <button
                        type="button"
                        disabled={scaleBusy || actionBusy}
                        onClick={() => void handleReadScale(d.collectionPoint.id)}
                        className="rounded-lg border border-brand/30 bg-white px-3 py-1.5 text-xs font-semibold text-brand hover:bg-support disabled:opacity-60"
                      >
                        {scaleBusy ? 'Tartı okunuyor…' : 'Tartıdan al (ESP32)'}
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label htmlFor={`weight-${d.id}`} className="block text-xs font-semibold text-deep">
                          Gerçek Ağırlık (kg)
                        </label>
                        <input
                          id={`weight-${d.id}`}
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="50"
                          value={draft.weight}
                          onChange={(e) => setDraft((p) => ({ ...p, weight: e.target.value }))}
                          className="mt-1 w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor={`quality-${d.id}`} className="block text-xs font-semibold text-deep">
                          Kalite
                        </label>
                        <select
                          id={`quality-${d.id}`}
                          value={draft.quality}
                          onChange={(e) => setDraft((p) => ({ ...p, quality: e.target.value as Quality }))}
                          className="mt-1 w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                        >
                          <option value="good">İyi (×1,2)</option>
                          <option value="normal">Normal (×1,0)</option>
                          <option value="low">Düşük (×0,5)</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor={`source-${d.id}`} className="block text-xs font-semibold text-deep">
                          Ağırlık Kaynağı
                        </label>
                        <select
                          id={`source-${d.id}`}
                          value={draft.weightSource}
                          onChange={(e) => setDraft((p) => ({ ...p, weightSource: e.target.value as WeightSource }))}
                          className="mt-1 w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                        >
                          <option value="MANUAL">Görevli tartımı (MANUAL)</option>
                          <option value="SCALE">ESP32 tartı (SCALE)</option>
                          <option value="SIMULATED">Simülasyon (SIMULATED · DEMO)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor={`notes-${d.id}`} className="block text-xs font-semibold text-deep">
                        Not (isteğe bağlı)
                      </label>
                      <input
                        id={`notes-${d.id}`}
                        type="text"
                        maxLength={300}
                        value={draft.notes}
                        onChange={(e) => setDraft((p) => ({ ...p, notes: e.target.value }))}
                        placeholder="Örn. Temiz ayrıştırılmış organik atık"
                        className="mt-1 w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void submitVerify(d.id)}
                        className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-60"
                      >
                        {actionBusy ? 'Doğrulanıyor…' : 'Onayla ve Doğrula'}
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => {
                          setActiveId(null);
                          setActiveAction(null);
                        }}
                        className="rounded-xl border border-ink/20 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Reddetme Formu */}
                {isEditing && activeAction === 'reject' ? (
                  <div className="mt-4 space-y-3 rounded-xl border border-danger/25 bg-danger/5 p-4">
                    <label htmlFor={`reject-${d.id}`} className="block text-xs font-semibold text-danger">
                      Ret Gerekçesi (zorunlu, en az 3 karakter)
                    </label>
                    <textarea
                      id={`reject-${d.id}`}
                      rows={2}
                      maxLength={300}
                      value={draft.rejectReason}
                      onChange={(e) => setDraft((p) => ({ ...p, rejectReason: e.target.value }))}
                      placeholder="Örn. Ambalaj ve plastik karışımı bulunduğu için kabul edilmedi."
                      className="w-full rounded-lg border border-danger/30 bg-white px-3 py-2 text-sm text-ink focus:border-danger focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void submitReject(d.id)}
                        className="rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        {actionBusy ? 'Reddediliyor…' : 'Reddi Onayla (0 WP)'}
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => {
                          setActiveId(null);
                          setActiveAction(null);
                        }}
                        className="rounded-xl border border-ink/20 bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Tamamlanmis kayit ozeti */}
                {d.status === 'VERIFIED' ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-support pt-3 text-xs">
                    {d.co2eAvoidedKg !== null ? (
                      <span className="rounded-md bg-support px-2 py-1 font-semibold text-brand">
                        {formatCo2e(d.co2eAvoidedKg)} (tahmini)
                      </span>
                    ) : null}
                    {d.points !== null ? (
                      <span className="rounded-md bg-canvas px-2 py-1 font-semibold text-deep">
                        {formatPoints(d.points)}
                      </span>
                    ) : null}
                    {d.quality ? <span className="text-ink/70">{qualityLabel(d.quality)}</span> : null}
                    {d.weightSource ? <WeightSourceBadge source={d.weightSource} /> : null}
                  </div>
                ) : null}

                {d.status === 'REJECTED' && d.rejectReason ? (
                  <p className="mt-3 border-t border-support pt-2.5 text-xs text-danger">
                    <strong>Ret gerekçesi:</strong> {d.rejectReason}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
