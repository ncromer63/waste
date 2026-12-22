def edit(p, pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a,s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)

edit('src/services/apiError.ts',[("""/** Kullaniciya gosterilecek metin; teknik hata ayrintisi sizdirmaz. */
export const errorMessage = (e: unknown): string => (e instanceof ApiError ? e.message : GENERIC_MESSAGE);""",
"""/** Bilinen kotuye kullanim hatalari her zaman Turkce ve ayni metinle gosterilir. */
const CODE_MESSAGES: Record<string, string> = {
  DAILY_DEPOSIT_LIMIT: 'Günlük teslim sınırına ulaştınız. Yarın yeni teslim oluşturabilirsiniz.',
  REVIEW_NOTE_REQUIRED: '8 kg üstü teslim için inceleme notu zorunlu (en az 10 karakter).',
};

/** Kullaniciya gosterilecek metin; teknik hata ayrintisi sizdirmaz. */
export const errorMessage = (e: unknown): string =>
  e instanceof ApiError ? (CODE_MESSAGES[e.code] ?? e.message) : GENERIC_MESSAGE;""")])

edit('src/services/validation.ts',[("""export function validateReason(""","""export const MIN_REVIEW_NOTE = 10;

export function validateReviewNote(input: string): string | null {
  return input.trim().length < MIN_REVIEW_NOTE
    ? `İnceleme notu en az ${MIN_REVIEW_NOTE} karakter olmalı.`
    : null;
}

export function validateReason(""")])

edit('src/features/deposits/DepositPage.tsx',[
("""async function loadDepositPage""","""/** Sunucu capped isaretlediyse puan siniri bilgisi; hesap sunucudadir. */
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

async function loadDepositPage"""),
("import { parseWeight }","import type { Deposit } from '../../services/types.ts';\nimport { parseWeight }"),
("""                    {d.status === 'REJECTED' && d.rejectReason ? (""","""                    <CappedNotice deposit={d} />

                    {d.status === 'REJECTED' && d.rejectReason ? ("""),
("""      setSubmitSuccess(
        `Teslim talebi oluşturuldu (${formatKg(created.declaredWeightKg)} · ${created.wasteType.name}). Görevli tartımı bekleniyor.`,
      );""","""      setSubmitSuccess(
        `Teslim talebi oluşturuldu (${formatKg(created.declaredWeightKg)} · ${created.wasteType.name}). Görevli tartımı bekleniyor.` +
          (created.capped ? ' Puan sınırına ulaştınız; bu teslim puan kazandırmayabilir.' : ''),
      );"""),
])

edit('src/features/operator/OperatorPage.tsx',[
("import { parseWeight, validateReason }","import { parseWeight, validateReason, validateReviewNote }"),
("""  notes: string;
  rejectReason: string;
}""","""  notes: string;
  reviewNote: string;
  rejectReason: string;
}"""),
("""  if (d.co2eAvoidedKg != null) parts.push(`önlenen emisyon tahmini ${formatCo2e(d.co2eAvoidedKg)}`);""","""  if (d.co2eAvoidedKg != null) parts.push(`önlenen emisyon tahmini ${formatCo2e(d.co2eAvoidedKg)}`);
  if (d.capped) parts.push('puan sınırına ulaşıldı (kısmi veya 0 puan)');"""),
("""    notes: '',
    rejectReason: '',
  });
  const { pending""","""    notes: '',
    reviewNote: '',
    rejectReason: '',
  });
  const [needsReviewNote, setNeedsReviewNote] = useState(false);
  const { pending"""),
("""    setActiveAction(null);
    setScaleNote(null);
  }""","""    setActiveAction(null);
    setScaleNote(null);
    setNeedsReviewNote(false);
  }"""),
("""    setActionSuccess(null);
    setDraft({
      weight: '',
      quality: 'good',
      weightSource: 'MANUAL',
      notes: '',
      rejectReason: '',""","""    setActionSuccess(null);
    setNeedsReviewNote(false);
    setDraft({
      weight: '',
      quality: 'good',
      weightSource: 'MANUAL',
      notes: '',
      reviewNote: '',
      rejectReason: '',"""),
("""      weightSource: 'MANUAL',
      notes: '',
      rejectReason: '',
    });
  }

  function handleReadScale""","""      weightSource: 'MANUAL',
      notes: '',
      reviewNote: '',
      rejectReason: '',
    });
  }

  function handleReadScale"""),
("""        if (e instanceof ApiError && e.status === 409) {""","""        if (e instanceof ApiError && e.code === 'REVIEW_NOTE_REQUIRED') setNeedsReviewNote(true);
        if (e instanceof ApiError && e.status === 409) {"""),
("""    setFormError(weight.ok ? null : weight.error);
    if (!weight.ok) return;
    const input = {""","""    const noteError = needsReviewNote ? validateReviewNote(draft.reviewNote) : null;
    setFormError(weight.ok ? noteError : weight.error);
    if (!weight.ok || noteError) return;
    const input = {"""),
("""      notes: draft.notes.trim() || undefined,
    };""","""      notes: draft.notes.trim() || undefined,
      ...(needsReviewNote ? { reviewNote: draft.reviewNote.trim() } : {}),
    };"""),
("""                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => submitVerify(d.id)}""","""                    {needsReviewNote ? (
                      <div>
                        <label htmlFor={`review-${d.id}`} className="block text-xs font-semibold text-deep">
                          İnceleme notu (8 kg üstü teslim için zorunlu, en az 10 karakter)
                        </label>
                        <textarea
                          id={`review-${d.id}`}
                          rows={2}
                          maxLength={300}
                          value={draft.reviewNote}
                          onChange={(e) => setDraft((p) => ({ ...p, reviewNote: e.target.value }))}
                          placeholder="Örn. Hane toplantısından kaynaklı, tartım iki kez doğrulandı."
                          className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                    ) : null}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => submitVerify(d.id)}"""),
("""                        {actionBusy ? 'Doğrulanıyor…' : 'Onayla ve Doğrula'}""","""                        {actionBusy ? 'Doğrulanıyor…' : needsReviewNote ? 'Notla Tekrar Gönder' : 'Onayla ve Doğrula'}"""),
("""                    {d.quality ? <span className="text-ink/75">{qualityLabel(d.quality)}</span> : null}""","""                    {d.capped ? (
                      <span className="rounded-full bg-support px-2.5 py-1 font-semibold text-deep">Puan sınırı</span>
                    ) : null}
                    {d.quality ? <span className="text-ink/75">{qualityLabel(d.quality)}</span> : null}"""),
])
