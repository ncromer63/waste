import { useCallback, useEffect, useState } from 'react';
import {
  DemoBadge,
  isDemoDeposit,
  PriorityBadge,
  priorityReasonLabel,
  qualityLabel,
  StatusBadge,
  WeightSourceBadge,
} from '../../components/ui/Badges.tsx';
import { EmptyState, ErrorAlert, FieldError, LoadingState } from '../../components/ui/Feedback.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useReveal } from '../../hooks/useReveal.ts';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { ApiError, api } from '../../services/api.ts';
import { formatCo2e, formatDateTime, formatKg, formatPoints } from '../../services/format.ts';
import type { CollectionPriority, Deposit, DepositStatus, Quality, WeightSource } from '../../services/types.ts';
import { parseWeight, validateReason, validateReviewNote } from '../../services/validation.ts';

const POLL_MS = 3000;

const SOURCE_OPTIONS: Record<WeightSource, string> = {
  MANUAL: 'Elle girildi',
  SCALE: 'Tartıdan okundu',
  SIMULATED: 'Simülasyon (DEMO)',
};

type FilterStatus = DepositStatus | 'ALL';

interface VerifyDraft {
  weight: string;
  quality: Quality;
  weightSource: WeightSource;
  notes: string;
  reviewNote: string;
  rejectReason: string;
}

/** Sunucunun dondurdugu sonucu ozetler; burada hesap yapilmaz. */
export function verifiedMessage(d: Deposit): string {
  const parts = [`Teslim doğrulandı: ${formatKg(d.verifiedWeightKg ?? d.declaredWeightKg)}`];
  if (d.points != null) parts.push(formatPoints(d.points));
  if (d.co2eAvoidedKg != null) parts.push(`önlenen emisyon tahmini ${formatCo2e(d.co2eAvoidedKg)}`);
  if (d.capped) parts.push('puan sınırına ulaşıldı (kısmi veya 0 puan)');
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
    reviewNote: '',
    rejectReason: '',
  });
  const [needsReviewNote, setNeedsReviewNote] = useState(false);
  const { pending: actionBusy, error: requestError, run, clearError } = useSubmit();
  const [formError, setFormError] = useState<string | null>(null);
  const [reviewNoteError, setReviewNoteError] = useState<string | null>(null);
  const [scaleNote, setScaleNote] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const resultRef = useReveal<HTMLDivElement>(actionSuccess ?? (activeId ? null : requestError));

  // Form acilinca dogrudan yazmaya baslanir.
  useEffect(() => {
    if (activeId) document.getElementById(`${activeAction === 'reject' ? 'reject' : 'weight'}-${activeId}`)?.focus();
  }, [activeId, activeAction]);

  // Sunucu inceleme notu isterse alan acilir ve odaklanir.
  useEffect(() => {
    if (needsReviewNote && activeId) document.getElementById(`review-${activeId}`)?.focus();
  }, [needsReviewNote, activeId]);

  function closeForm() {
    setActiveId(null);
    setActiveAction(null);
    setScaleNote(null);
    setNeedsReviewNote(false);
    setReviewNoteError(null);
  }

  /** Vazgecince odak, ayni kaydin dugmesine doner; uzun listede yer kaybolmaz. */
  function cancelForm(id: string) {
    closeForm();
    requestAnimationFrame(() => document.getElementById(`verify-${id}`)?.focus());
  }

  function openVerify(deposit: Deposit) {
    setActiveId(deposit.id);
    setActiveAction('verify');
    setFormError(null);
    clearError();
    setScaleNote(null);
    setActionSuccess(null);
    setNeedsReviewNote(false);
    setReviewNoteError(null);
    setDraft({
      weight: '',
      quality: 'good',
      weightSource: 'MANUAL',
      notes: '',
      reviewNote: '',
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
      reviewNote: '',
      rejectReason: '',
    });
  }

  const [reading, setReading] = useState(false);

  function handleReadScale(pointId: string) {
    setReading(true);
    setFormError(null);
    setScaleNote(null);
    void run(async () => {
      try {
        const latest = await api.latestScaleReading(pointId);
        setDraft((prev) => ({ ...prev, weight: String(latest.weightKg), weightSource: 'SCALE' }));
        setScaleNote(`Tartıdan alındı: ${formatKg(latest.weightKg)} (${formatDateTime(latest.receivedAt)})`);
      } finally {
        setReading(false);
      }
    });
  }

  /** Tartidan okunan deger elle degistirilirse kaynak artik tarti degil, gorevlidir. */
  function changeWeight(weight: string) {
    const overridesScale = scaleNote !== null;
    setScaleNote(null);
    setFormError(null);
    setDraft((p) => ({ ...p, weight, weightSource: overridesScale ? 'MANUAL' : p.weightSource }));
  }

  /** 409: kayit baska yerde sonuclanmis. Form kapanir, liste ve oncelik yenilenir, sunucunun mesaji gosterilir. */
  function settle(action: () => Promise<string>) {
    void run(async () => {
      try {
        setActionSuccess(await action());
      } catch (e: unknown) {
        if (e instanceof ApiError && e.code === 'REVIEW_NOTE_REQUIRED') setNeedsReviewNote(true);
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
    const noteError = needsReviewNote ? validateReviewNote(draft.reviewNote) : null;
    setFormError(weight.ok ? null : weight.error);
    setReviewNoteError(noteError);
    if (!weight.ok || noteError) {
      document.getElementById(`${weight.ok ? 'review' : 'weight'}-${depositId}`)?.focus();
      return;
    }
    const input = {
      verifiedWeightKg: weight.value,
      quality: draft.quality,
      weightSource: draft.weightSource,
      notes: draft.notes.trim() || undefined,
      ...(needsReviewNote ? { reviewNote: draft.reviewNote.trim() } : {}),
    };
    settle(async () => verifiedMessage(await api.verifyDeposit(depositId, input)));
  }

  function submitReject(depositId: string) {
    const error = validateReason(draft.rejectReason);
    setActionSuccess(null);
    setFormError(error);
    if (error) {
      document.getElementById(`reject-${depositId}`)?.focus();
      return;
    }
    const reason = draft.rejectReason.trim();
    settle(async () => {
      await api.rejectDeposit(depositId, { reason });
      return 'Teslim gerekçeli olarak reddedildi (puan: 0 WP).';
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Görevli Doğrulama Paneli</h1>
          <p className="mt-2 text-sm text-ink/80">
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
              aria-pressed={filter === item.key}
              onClick={() => setFilter(item.key)}
              className={`min-h-9 rounded-action px-3.5 py-1.5 text-xs font-semibold transition ${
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

      <div ref={resultRef} tabIndex={-1} className="outline-none empty:hidden">
        {actionSuccess ? (
          <div
            role="status"
            className="rounded-[var(--radius-card)] border border-brand/25 bg-support p-4 text-sm font-medium text-deep"
          >
            {actionSuccess}
          </div>
        ) : null}
        {/* Form acikken istek hatasi formun icinde gosterilir. */}
        {requestError && !activeId ? <ErrorAlert message={requestError} /> : null}
      </div>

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
          description={filter === 'PENDING' ? 'Yeni teslim gelince burada görünür.' : 'Başka bir filtre seçebilirsiniz.'}
        />
      ) : (
        <div className="space-y-4">
          {deposits.map((d) => {
            const isEditing = activeId === d.id;
            return (
              <article
                key={d.id}
                className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)] sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-semibold text-deep">{d.wasteType.name}</h2>
                      <StatusBadge status={d.status} />
                      {isDemoDeposit(d) ? <DemoBadge /> : null}
                    </div>
                    <p className="mt-1 text-xs text-ink/75">
                      Kayıt: <code>{d.id}</code> · {d.collectionPoint.name} · {formatDateTime(d.createdAt)}
                    </p>
                  </div>

                  <div className="text-right text-sm">
                    <div className="font-medium text-ink">Beyan: {formatKg(d.declaredWeightKg)}</div>
                    {d.verifiedWeightKg != null ? (
                      <div className="font-semibold text-brand">Tartım: {formatKg(d.verifiedWeightKg)}</div>
                    ) : null}
                  </div>
                </div>

                {d.status === 'PENDING' && !isEditing ? (
                  <div className="mt-5 flex flex-wrap gap-2.5 border-t border-ink/10 pt-4">
                    <button
                      type="button"
                      id={`verify-${d.id}`}
                      onClick={() => openVerify(d)}
                      className="rounded-action bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-deep"
                    >
                      Tart ve Doğrula
                    </button>
                    <button
                      type="button"
                      onClick={() => openReject(d)}
                      className="rounded-action border border-danger/35 bg-white px-5 py-2 text-sm font-semibold text-danger transition hover:bg-danger/5"
                    >
                      Gerekçeyle Reddet
                    </button>
                  </div>
                ) : null}

                {/* Dogrulama Formu */}
                {isEditing && activeAction === 'verify' ? (
                  <div className="mt-5 space-y-4 rounded-2xl border border-brand/20 bg-support/50 p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-deep">Doğrulama Bilgileri</h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`weight-${d.id}`} className="block text-xs font-semibold text-deep">
                          Gerçek Ağırlık (kg)
                        </label>
                        <div className="mt-1.5 flex gap-2">
                          <input
                            id={`weight-${d.id}`}
                            type="text"
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder="0,0"
                            value={draft.weight}
                            onChange={(e) => changeWeight(e.target.value)}
                            aria-invalid={formError !== null}
                            aria-describedby={formError ? `weight-error-${d.id}` : undefined}
                            className="min-w-0 flex-1 rounded-2xl border border-ink/15 bg-white px-3.5 py-2 text-2xl font-semibold text-ink aria-invalid:border-danger focus:border-brand focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleReadScale(d.collectionPoint.id)}
                            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl border border-brand/30 bg-white px-4 text-sm font-semibold text-brand transition hover:bg-support disabled:opacity-60"
                          >
                            <Icon name="scale" className="h-4 w-4" />
                            {reading ? 'Okunuyor…' : 'Tartıdan al'}
                          </button>
                        </div>
                        <p role="status" className={scaleNote ? 'mt-1.5 text-xs font-medium text-brand' : 'sr-only'}>
                          {scaleNote}
                        </p>
                        <FieldError id={`weight-error-${d.id}`} message={formError} />
                      </div>

                      <div>
                        <label htmlFor={`quality-${d.id}`} className="block text-xs font-semibold text-deep">
                          Kalite
                        </label>
                        <select
                          id={`quality-${d.id}`}
                          value={draft.quality}
                          onChange={(e) => setDraft((p) => ({ ...p, quality: e.target.value as Quality }))}
                          className="mt-1.5 min-h-12 w-full rounded-2xl border border-ink/15 bg-white px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                        >
                          <option value="good">İyi (×1,2)</option>
                          <option value="normal">Normal (×1,0)</option>
                          <option value="low">Düşük (×0,5)</option>
                        </select>
                      </div>
                    </div>

                    <details className="rounded-2xl border border-ink/10 bg-white px-4 py-1">
                      <summary className="cursor-pointer py-2.5 text-xs font-semibold text-deep">
                        Diğer bilgiler · Ağırlık: {SOURCE_OPTIONS[draft.weightSource]}
                      </summary>
                      <div className="grid grid-cols-1 gap-4 pb-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor={`source-${d.id}`} className="block text-xs font-semibold text-deep">
                            Ağırlık Kaynağı
                          </label>
                          <select
                            id={`source-${d.id}`}
                            value={draft.weightSource}
                            onChange={(e) => setDraft((p) => ({ ...p, weightSource: e.target.value as WeightSource }))}
                            className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                          >
                            <option value="MANUAL">{SOURCE_OPTIONS.MANUAL}</option>
                            <option value="SCALE">{SOURCE_OPTIONS.SCALE}</option>
                            <option value="SIMULATED">{SOURCE_OPTIONS.SIMULATED}</option>
                          </select>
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
                            className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                          />
                        </div>
                      </div>
                    </details>

                    {needsReviewNote ? (
                      <div>
                        <label htmlFor={`review-${d.id}`} className="block text-xs font-semibold text-deep">
                          İnceleme notu (8 kg üstü teslim için zorunlu, en az 10 karakter)
                        </label>
                        <textarea
                          id={`review-${d.id}`}
                          rows={2}
                          maxLength={300}
                          value={draft.reviewNote}
                          onChange={(e) => {
                            setReviewNoteError(null);
                            setDraft((p) => ({ ...p, reviewNote: e.target.value }));
                          }}
                          aria-invalid={reviewNoteError !== null}
                          aria-describedby={reviewNoteError ? `review-error-${d.id}` : undefined}
                          placeholder="Örn. Hane toplantısından kaynaklı, tartım iki kez doğrulandı."
                          className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm text-ink aria-invalid:border-danger focus:border-brand focus:outline-none"
                        />
                        <FieldError id={`review-error-${d.id}`} message={reviewNoteError} />
                      </div>
                    ) : null}

                    {requestError ? <ErrorAlert message={requestError} /> : null}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => submitVerify(d.id)}
                        className="rounded-action bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-60"
                      >
                        {actionBusy && !reading ? 'Doğrulanıyor…' : needsReviewNote ? 'Notla Tekrar Gönder' : 'Onayla ve Doğrula'}
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => cancelForm(d.id)}
                        className="rounded-action border border-ink/15 bg-white px-5 py-2 text-sm font-semibold text-ink hover:bg-canvas"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Reddetme Formu */}
                {isEditing && activeAction === 'reject' ? (
                  <div className="mt-5 space-y-3 rounded-2xl border border-danger/25 bg-danger/5 p-5">
                    <label htmlFor={`reject-${d.id}`} className="block text-xs font-semibold text-danger">
                      Ret Gerekçesi (zorunlu, en az 3 karakter)
                    </label>
                    <textarea
                      id={`reject-${d.id}`}
                      rows={2}
                      maxLength={300}
                      value={draft.rejectReason}
                      onChange={(e) => {
                        setFormError(null);
                        setDraft((p) => ({ ...p, rejectReason: e.target.value }));
                      }}
                      aria-invalid={formError !== null}
                      aria-describedby={formError ? `reject-error-${d.id}` : undefined}
                      placeholder="Örn. Ambalaj ve plastik karışımı bulunduğu için kabul edilmedi."
                      className="w-full rounded-xl border border-danger/30 bg-white px-3 py-2 text-sm text-ink focus:border-danger focus:outline-none"
                    />
                    <FieldError id={`reject-error-${d.id}`} message={formError} />
                    {requestError ? <ErrorAlert message={requestError} /> : null}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => submitReject(d.id)}
                        className="rounded-action bg-danger px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        {actionBusy ? 'Reddediliyor…' : 'Reddi Onayla (0 WP)'}
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => cancelForm(d.id)}
                        className="rounded-action border border-ink/15 bg-white px-5 py-2 text-sm font-semibold text-ink hover:bg-canvas"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Tamamlanmis kayit ozeti */}
                {d.status === 'VERIFIED' ? (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-3 text-xs">
                    {d.co2eAvoidedKg != null ? (
                      <span className="rounded-full bg-support px-2.5 py-1 font-semibold text-brand">
                        {formatCo2e(d.co2eAvoidedKg)} (tahmini)
                      </span>
                    ) : null}
                    {d.points != null ? (
                      <span className="rounded-full bg-gold-soft px-2.5 py-1 font-semibold text-gold">
                        {formatPoints(d.points)}
                      </span>
                    ) : null}
                    {d.capped ? (
                      <span className="rounded-full bg-support px-2.5 py-1 font-semibold text-deep">Puan sınırı</span>
                    ) : null}
                    {d.quality ? <span className="text-ink/75">{qualityLabel(d.quality)}</span> : null}
                    {d.weightSource ? <WeightSourceBadge source={d.weightSource} /> : null}
                  </div>
                ) : null}

                {d.status === 'REJECTED' && d.rejectReason ? (
                  <p className="mt-4 border-t border-ink/10 pt-3 text-xs text-danger">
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
