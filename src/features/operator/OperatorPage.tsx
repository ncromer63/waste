import { useCallback, useState } from 'react';
import {
  DemoBadge,
  isDemoDeposit,
  PriorityBadge,
  priorityReasonLabel,
  qualityLabel,
  StatusBadge,
  WeightSourceBadge,
} from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { ApiError, api } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatPoints } from '../../services/format.ts';
import type { CollectionPriority, Deposit, DepositStatus, Quality, WeightSource } from '../../services/types.ts';
import { parseWeight, validateReason } from '../../services/validation.ts';

const POLL_MS = 3000;

type FilterStatus = DepositStatus | 'ALL';

interface VerifyDraft {
  weight: string;
  quality: Quality;
  weightSource: WeightSource;
  notes: string;
  rejectReason: string;
}

/** Sunucunun dondurdugu sonucu ozetler; burada hesap yapilmaz. */
export function verifiedMessage(d: Deposit): string {
  const parts = [`Teslim doğrulandı: ${formatKg(d.verifiedWeightKg ?? d.declaredWeightKg)}`];
  if (d.points != null) parts.push(formatPoints(d.points));
  if (d.co2eAvoidedKg != null) parts.push(`önlenen emisyon tahmini ${formatCo2e(d.co2eAvoidedKg)}`);
  return parts.join(' · ');
}

/** T-71 (ADR-0009): Toplama onceligi karti (sunucu siralamasini korur, hesap yapmaz). */
export function CollectionPriorityCard({
  items,
  loading = false,
  error = null,
  onRetry,
}: {
  items: CollectionPriority[] | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  const hasDemo = Boolean(items?.some((item) => item.includesDemoData));

  return (
    <section
      aria-label="Toplama Önceliği"
      className="rounded-2xl border border-support bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-bold text-deep">Toplama Önceliği</h2>
        {hasDemo ? <DemoBadge /> : null}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-ink">
        Tahmini; yalnız bekleyen beyan ağırlığından. Toplamlara ve iklim hesabına girmez.
      </p>

      <div className="mt-4 space-y-3">
        {error ? <ErrorAlert message={error} onRetry={onRetry} /> : null}

        {loading ? (
          <LoadingState label="Toplama önceliği yükleniyor…" />
        ) : !items ? null : items.length === 0 ? (
          <EmptyState
            title="Toplama önceliği kaydı yok"
            description="Aktif toplama noktaları için öncelik verisi oluştuğunda burada görünecektir."
          />
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => {
              const reasonNote = priorityReasonLabel(item.levelReason);
              return (
                <li key={item.pointId} className="rounded-xl border border-support bg-canvas/70 p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words text-sm font-bold text-deep">{item.name}</h3>
                        <PriorityBadge level={item.level} />
                        {reasonNote ? (
                          <span className="inline-flex items-center rounded-md border border-ink/20 bg-white px-2 py-0.5 text-xs font-medium text-deep">
                            {reasonNote}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="shrink-0 text-xs font-medium text-ink">
                      Skor: <span className="text-sm font-bold text-deep">{item.score ?? '-'}</span>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink">
                    <span>
                      Bekleyen: <strong className="font-semibold text-deep">{item.pendingCount}</strong>
                    </span>
                    <span>
                      Beyan: <strong className="font-semibold text-deep">{formatKg(item.pendingDeclaredKg)}</strong>
                    </span>
                  </div>

                  {item.level === 'UNKNOWN' && item.error?.message ? (
                    <p className="mt-2 break-words rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs text-slate-700">
                      {item.error.message}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

export function OperatorPage() {
  const [filter, setFilter] = useState<FilterStatus>('PENDING');
  const load = useCallback(() => api.operatorDeposits(filter === 'ALL' ? undefined : filter), [filter]);
  const { data, error: loadError, loading, refresh } = useResource(load, POLL_MS);
  const {
    data: priorities,
    error: priorityError,
    loading: priorityLoading,
    refresh: refreshPriority,
  } = useResource(api.collectionPriority, POLL_MS);
  const deposits = data ?? [];

  function refreshAll() {
    refresh();
    refreshPriority();
  }

  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<'verify' | 'reject' | null>(null);
  const [draft, setDraft] = useState<VerifyDraft>({
    weight: '',
    quality: 'good',
    weightSource: 'MANUAL',
    notes: '',
    rejectReason: '',
  });
  const { pending: actionBusy, error: requestError, run, clearError } = useSubmit();
  const [formError, setFormError] = useState<string | null>(null);
  const [scaleNote, setScaleNote] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const actionError = formError ?? requestError;

  function closeForm() {
    setActiveId(null);
    setActiveAction(null);
    setScaleNote(null);
  }

  function openVerify(deposit: Deposit) {
    setActiveId(deposit.id);
    setActiveAction('verify');
    setFormError(null);
    clearError();
    setScaleNote(null);
    setActionSuccess(null);
    setDraft({
      weight: '',
      quality: 'good',
      weightSource: 'MANUAL',
      notes: '',
      rejectReason: '',
    });
  }

  function openReject(deposit: Deposit) {
    setActiveId(deposit.id);
    setActiveAction('reject');
    setFormError(null);
    clearError();
    setScaleNote(null);
    setActionSuccess(null);
    setDraft({
      weight: '',
      quality: 'normal',
      weightSource: 'MANUAL',
      notes: '',
      rejectReason: '',
    });
  }

  function handleReadScale(pointId: string) {
    setFormError(null);
    setScaleNote(null);
    void run(async () => {
      const reading = await api.latestScaleReading(pointId);
      setDraft((prev) => ({ ...prev, weight: String(reading.weightKg), weightSource: 'SCALE' }));
      setScaleNote(`Tartıdan alındı: ${formatKg(reading.weightKg)} (${formatDateTime(reading.receivedAt)})`);
    });
  }

  /** 409: kayit baska yerde sonuclanmis. Form kapanir, liste ve oncelik yenilenir, sunucunun mesaji gosterilir. */
  function settle(action: () => Promise<string>) {
    void run(async () => {
      try {
        setActionSuccess(await action());
      } catch (e: unknown) {
        if (e instanceof ApiError && e.status === 409) {
          closeForm();
          refreshAll();
        }
        throw e;
      }
      closeForm();
      refreshAll();
    });
  }

  function submitVerify(depositId: string) {
    const weight = parseWeight(draft.weight);
    setActionSuccess(null);
    setFormError(weight.ok ? null : weight.error);
    if (!weight.ok) return;
    const input = {
      verifiedWeightKg: weight.value,
      quality: draft.quality,
      weightSource: draft.weightSource,
      notes: draft.notes.trim() || undefined,
    };
    settle(async () => verifiedMessage(await api.verifyDeposit(depositId, input)));
  }

  function submitReject(depositId: string) {
    const error = validateReason(draft.rejectReason);
    setActionSuccess(null);
    setFormError(error);
    if (error) return;
    const reason = draft.rejectReason.trim();
    settle(async () => {
      await api.rejectDeposit(depositId, { reason });
      return 'Teslim gerekçeli olarak reddedildi (puan: 0 WP).';
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-deep">Görevli Doğrulama Paneli</h1>
          <p className="mt-1 text-sm text-ink/80">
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

      <CollectionPriorityCard
        items={priorities}
        loading={priorityLoading}
        error={priorityError}
        onRetry={refreshPriority}
      />

      {loadError ? <ErrorAlert message={loadError} onRetry={refresh} /> : null}

      {loading ? (
        <LoadingState label="Teslim kayıtları yükleniyor…" />
      ) : !data ? null : deposits.length === 0 ? (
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
                      {isDemoDeposit(d) ? <DemoBadge /> : null}
                    </div>
                    <p className="mt-1 text-xs text-ink/80">
                      Kayıt: <code>{d.id}</code> · {d.collectionPoint.name} · {formatDateTime(d.createdAt)}
                    </p>
                  </div>

                  <div className="text-right text-sm">
                    <div className="font-medium text-ink">Beyan: {formatKg(d.declaredWeightKg)}</div>
                    {d.verifiedWeightKg != null ? (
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
                        disabled={actionBusy}
                        onClick={() => handleReadScale(d.collectionPoint.id)}
                        className="rounded-lg border border-brand/30 bg-white px-3 py-1.5 text-xs font-semibold text-brand hover:bg-support disabled:opacity-60"
                      >
                        {actionBusy ? 'Okunuyor…' : 'Tartıdan al (ESP32)'}
                      </button>
                    </div>
                    {scaleNote ? (
                      <p role="status" className="text-xs font-medium text-brand">
                        {scaleNote}
                      </p>
                    ) : null}

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label htmlFor={`weight-${d.id}`} className="block text-xs font-semibold text-deep">
                          Gerçek Ağırlık (kg)
                        </label>
                        <input
                          id={`weight-${d.id}`}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="Tartıda okunan"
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
                        onClick={() => submitVerify(d.id)}
                        className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-60"
                      >
                        {actionBusy ? 'Doğrulanıyor…' : 'Onayla ve Doğrula'}
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={closeForm}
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
                        onClick={() => submitReject(d.id)}
                        className="rounded-xl bg-danger px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        {actionBusy ? 'Reddediliyor…' : 'Reddi Onayla (0 WP)'}
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={closeForm}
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
                    {d.co2eAvoidedKg != null ? (
                      <span className="rounded-md bg-support px-2 py-1 font-semibold text-brand">
                        {formatCo2e(d.co2eAvoidedKg)} (tahmini)
                      </span>
                    ) : null}
                    {d.points != null ? (
                      <span className="rounded-md bg-canvas px-2 py-1 font-semibold text-deep">
                        {formatPoints(d.points)}
                      </span>
                    ) : null}
                    {d.quality ? <span className="text-ink/80">{qualityLabel(d.quality)}</span> : null}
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
