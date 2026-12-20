import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { DemoBadge, EVENT_TYPE_LABELS } from '../../components/ui/Badges.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { CopyButton } from '../../components/ui/CopyButton.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useReveal } from '../../hooks/useReveal.ts';
import { ApiError, api, errorMessage } from '../../services/api.ts';
import {
  formatCo2e,
  formatDate,
  formatKg,
  formatKwh,
  formatNumber,
  formatPoints,
  shortenHash,
} from '../../services/format.ts';
import {
  parseReceiptJson,
  verifyReceipt,
  type ReceiptVerificationResult,
} from '../../services/ledgerVerify.ts';
import type { Receipt, ReceiptSummary, TransparencyDay, TransparencySummary } from '../../services/types.ts';

async function loadTransparencyData() {
  const [days, summary] = await Promise.all([api.transparencyDays(30), api.transparencySummary()]);
  return { days, summary };
}

export function TransparencyDaysList({ days }: { days: TransparencyDay[] }) {
  if (days.length === 0) {
    return (
      <EmptyState
        title="Henüz kapanmış gün kaydı yok"
        description="İlk gün kapandığında günün kayıt özeti ve toplu istatistikler burada yayımlanacaktır."
      />
    );
  }

  return (
    <div className="space-y-3">
      {days.map((day) => (
        <article
          key={day.date}
          className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)]"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-deep">{formatDate(day.date)}</h3>
                <span className="font-mono text-xs text-ink/75">{day.date}</span>
                {day.includesDemoData ? <DemoBadge /> : null}
              </div>

              {day.merkleRoot ? (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-ink/70">Günün özeti:</span>
                  <code
                    className="rounded-lg bg-support px-2 py-0.5 font-mono text-deep"
                    title={day.merkleRoot}
                  >
                    {shortenHash(day.merkleRoot, 10, 8)}
                  </code>
                  <CopyButton value={day.merkleRoot} label="Özeti kopyala" />
                </div>
              ) : (
                <p className="mt-2 text-xs text-ink/70">Günün özeti henüz yayımlanmadı.</p>
              )}
            </div>

            {day.suppressed ? (
              <div
                role="note"
                className="rounded-2xl border border-ink/10 bg-support/60 px-4 py-2.5 text-xs font-medium text-deep"
              >
                5’ten az katılımcı — gizlilik için gösterilmiyor
              </div>
            ) : (
              <div className="flex flex-wrap gap-4 text-right text-xs">
                <div>
                  <span className="block text-ink/75">Olay</span>
                  <span className="font-semibold text-deep">
                    {day.eventCount !== null ? formatNumber(day.eventCount) : '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-ink/75">Atık</span>
                  <span className="font-semibold text-deep">
                    {day.verifiedKg !== null ? formatKg(day.verifiedKg) : '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-ink/75">CO₂e (tahmini)</span>
                  <span className="font-semibold text-brand">
                    {day.co2eAvoidedKg !== null ? formatCo2e(day.co2eAvoidedKg) : '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-ink/75">Kazanılan / Harcanan</span>
                  <span className="font-semibold text-deep">
                    {day.pointsEarned !== null ? formatPoints(day.pointsEarned) : '—'} /{' '}
                    {day.pointsRedeemed !== null ? formatPoints(day.pointsRedeemed) : '—'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

interface StepItem {
  label: string;
  detail: string;
  state: 'pass' | 'fail' | 'pending';
}

export function ReceiptVerificationSteps({
  receipt,
  result,
  publishedRoot,
}: {
  receipt: Receipt;
  result: ReceiptVerificationResult;
  publishedRoot: string | null;
}) {
  const steps: StepItem[] = [
    {
      label: 'Kaydın bütünlüğü',
      detail: result.chainOk
        ? `#${receipt.seq} numaralı kayıt değişmemiş (SHA-256 özeti eşleşiyor).`
        : 'Kayıt, makbuzdaki özetle eşleşmedi.',
      state: result.chainOk ? 'pass' : 'fail',
    },
    {
      label: 'Günün kapanması',
      detail: result.sealed
        ? `${formatDate(receipt.day)} günü kapandı ve özeti oluşturuldu.`
        : `${formatDate(receipt.day)} günü henüz kapanmadı; özet gün kapanınca oluşur.`,
      state: result.sealed ? 'pass' : 'pending',
    },
    {
      label: 'Kaydın günün özetinde yer alması',
      detail: !result.sealed
        ? 'Gün kapanınca kontrol edilebilir.'
        : result.inclusionOk
          ? `Kayıt o günün özetine dahil (${receipt.proof?.length ?? 0} adımlı Merkle kanıtı).`
          : 'Kayıt o günün özetinde bulunamadı.',
      state: !result.sealed ? 'pending' : result.inclusionOk ? 'pass' : 'fail',
    },
    {
      label: 'Yayımlanan özetle eşleşme',
      detail: !result.sealed
        ? 'Gün kapanınca yayımlanacak özet bekleniyor.'
        : result.rootMatches
          ? 'Hesaplanan özet, bu sayfada yayımlanan günlük özetle aynı.'
          : publishedRoot === null
            ? 'Bu günün yayımlanmış özeti bulunamadı.'
            : 'Hesaplanan özet, yayımlanan günlük özetten farklı.',
      state: !result.sealed ? 'pending' : result.rootMatches ? 'pass' : 'fail',
    },
  ];

  const verdict = steps.some((s) => s.state === 'fail')
    ? {
        tone: 'border-danger/30 bg-danger/5 text-danger',
        icon: 'circle-x' as const,
        title: 'Makbuz doğrulanamadı',
        text:
          result.chainOk && result.inclusionOk && publishedRoot === null
            ? 'Bu günün yayımlanmış özeti bulunamadı. Daha sonra tekrar deneyin.'
            : 'Makbuz verisi eksik veya değişmiş olabilir. Makbuzunuzu Cüzdanım sayfasından açıp yeniden deneyin.',
      }
    : steps.some((s) => s.state === 'pending')
      ? {
          tone: 'border-gold/30 bg-gold-soft text-gold',
          icon: 'clock' as const,
          title: 'Kayıt sağlam, gün henüz kapanmadı',
          text: 'Günün özeti yayımlanınca makbuzunuzu yeniden doğrulayabilirsiniz.',
        }
      : {
          tone: 'border-brand/30 bg-support text-brand',
          icon: 'circle-check' as const,
          title: 'Makbuz geçerli',
          text: 'Kaydınız değişmemiş ve herkese açık günlük özetle eşleşiyor.',
        };

  return (
    <div className="space-y-3 rounded-2xl border border-ink/10 bg-canvas p-4 sm:p-5">
      <div className={`flex items-start gap-3 rounded-2xl border p-4 ${verdict.tone}`}>
        <Icon name={verdict.icon} className="mt-0.5 h-6 w-6 shrink-0" />
        <div>
          <p className="text-lg font-semibold tracking-tight">{verdict.title}</p>
          <p className="mt-0.5 text-sm text-ink">{verdict.text}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-deep">Doğrulama Sonucu</h3>
        <span className="font-mono text-xs text-ink/70">
          Olay #{receipt.seq} · {formatDate(receipt.day)}
        </span>
      </div>

      <ul className="space-y-2.5">
        {steps.map((step) => (
          <li
            key={step.label}
            className="flex items-start gap-3 rounded-xl border border-ink/10 bg-white p-3.5 text-xs"
          >
            <span
              role="img"
              aria-label={
                step.state === 'pass' ? 'Başarılı' : step.state === 'fail' ? 'Başarısız' : 'Beklemede'
              }
              className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-bold ${
                step.state === 'pass'
                  ? 'bg-brand text-white'
                  : step.state === 'fail'
                    ? 'bg-danger text-white'
                    : 'bg-support text-deep'
              }`}
            >
              {step.state === 'pass' ? '✓' : step.state === 'fail' ? '✕' : '•'}
            </span>
            <div>
              <p className="font-semibold text-deep">{step.label}</p>
              <p className="mt-0.5 text-ink/75">{step.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TransparencySummaryStrip({ summary }: { summary: TransparencySummary }) {
  return (
    <div className="space-y-3">
      {summary.includesDemoData ? <DemoBadge /> : null}
      <TransparencySummaryBody summary={summary} />
    </div>
  );
}

function TransparencySummaryBody({ summary }: { summary: TransparencySummary }) {
  if (summary.suppressed) {
    return (
      <div
        role="status"
        className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 text-sm text-deep shadow-[var(--shadow-card)]"
      >
        <strong>Gizlilik eşiği:</strong> Toplamda 5’ten az farklı katılımcı bulunduğu için toplu istatistikler şu an
        gizlenmiştir.
      </div>
    );
  }

  return (
    <section aria-label="Toplam şeffaflık özeti" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)]">
        <p className="text-xs font-medium text-ink/70">Doğrulanmış Atık</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-deep">
          {summary.verifiedKg !== null ? formatKg(summary.verifiedKg) : '—'}
        </p>
        <p className="mt-1 text-xs text-ink/70">{summary.days} kapanmış gün</p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-brand/20 bg-support/55 p-5 shadow-[var(--shadow-card)]">
        <p className="text-xs font-medium text-ink/75">Önlenen Emisyon (Tahmini)</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-brand">
          {summary.co2eAvoidedKg !== null ? formatCo2e(summary.co2eAvoidedKg) : '—'}
        </p>
        <p className="mt-1 text-xs text-ink/75">Sürüm {summary.coefficientVersion}</p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)]">
        <p className="text-xs font-medium text-ink/70">Teorik Enerji (Tahmini)</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-deep">
          {summary.energyKwh !== null ? formatKwh(summary.energyKwh) : '—'}
        </p>
        <p className="mt-1 text-xs text-ink/70">Brüt kimyasal potansiyel</p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)]">
        <p className="text-xs font-medium text-ink/70">Kayıt Sayısı / Son Kayıt</p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-deep">
          {summary.eventCount !== null ? formatNumber(summary.eventCount) : '—'}
        </p>
        <p className="mt-1 font-mono text-xs text-ink/70">
          {summary.lastHash ? `#${summary.lastSeq ?? '—'} · ${shortenHash(summary.lastHash, 6, 4)}` : 'Henüz kayıt yok'}
        </p>
      </div>
    </section>
  );
}

export function TransparencyPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const { data, error, loading, refresh } = useResource(loadTransparencyData);

  const [myReceipts, setMyReceipts] = useState<ReceiptSummary[]>([]);
  const [myReceiptsError, setMyReceiptsError] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifiedReceipt, setVerifiedReceipt] = useState<Receipt | null>(null);
  const [verifyResult, setVerifyResult] = useState<ReceiptVerificationResult | null>(null);
  const [matchedPublishedRoot, setMatchedPublishedRoot] = useState<string | null>(null);

  const resultRef = useReveal<HTMLDivElement>(verifyError ?? verifyResult);

  const runVerification = useCallback(
    async (receipt: Receipt) => {
      setVerifying(true);
      setVerifyError(null);
      try {
        let publishedRoot: string | null = null;
        if (receipt.merkleRoot !== null) {
          const cachedDay = data?.days.find((d) => d.date === receipt.day);
          if (cachedDay) {
            publishedRoot = cachedDay.merkleRoot;
          } else {
            try {
              const fetchedDay = await api.transparencyDay(receipt.day);
              publishedRoot = fetchedDay.merkleRoot;
            } catch (err: unknown) {
              if (err instanceof ApiError && err.status === 404) {
                publishedRoot = null;
              } else {
                throw err;
              }
            }
          }
        }
        const result = await verifyReceipt(receipt, publishedRoot);
        setVerifiedReceipt(receipt);
        setMatchedPublishedRoot(publishedRoot);
        setVerifyResult(result);
      } catch (err: unknown) {
        setVerifyError(errorMessage(err));
        setVerifiedReceipt(null);
        setVerifyResult(null);
      } finally {
        setVerifying(false);
      }
    },
    [data],
  );

  const loadAndVerifyOwnReceipt = useCallback(
    async (eventId: string) => {
      if (!eventId) return;
      setSelectedEventId(eventId);
      setVerifying(true);
      setVerifyError(null);
      try {
        const receipt = await api.receiptById(eventId);
        setJsonInput(JSON.stringify(receipt, null, 2));
        await runVerification(receipt);
      } catch (err: unknown) {
        setVerifyError(errorMessage(err));
        setVerifying(false);
      }
    },
    [runVerification],
  );

  // Oturum aciksa kullanicinin makbuz listesini yukle
  useEffect(() => {
    if (!user) {
      setMyReceipts([]);
      setMyReceiptsError(null);
      return;
    }
    let active = true;
    api
      .myReceipts(undefined, 20)
      .then((page) => {
        if (active) setMyReceipts(page.items);
      })
      .catch((err: unknown) => {
        if (active) setMyReceiptsError(errorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [user]);

  // URL ?eventId=... ile gelindiyse otomatik yukle ve dogrula
  // Ayni eventId icin yalnizca bir kez: veri yenilenince kullanicinin duzenledigi JSON ezilmez.
  const queryEventId = searchParams.get('eventId');
  const autoVerifiedRef = useRef<string | null>(null);
  useEffect(() => {
    if (queryEventId && user && autoVerifiedRef.current !== queryEventId) {
      autoVerifiedRef.current = queryEventId;
      void loadAndVerifyOwnReceipt(queryEventId);
    }
  }, [queryEventId, user, loadAndVerifyOwnReceipt]);

  function handleVerifySubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = parseReceiptJson(jsonInput);
    if (!parsed.ok) {
      setVerifyError(parsed.error);
      setVerifiedReceipt(null);
      setVerifyResult(null);
      return;
    }
    void runVerification(parsed.receipt);
  }

  return (
    <div className="space-y-10">
      <div className="max-w-3xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">Herkese Açık Şeffaflık</p>
        <h1 className="text-4xl font-semibold tracking-tight text-deep sm:text-5xl">
          Şeffaf Defter ve Makbuz Doğrulama
        </h1>
        <p className="text-sm leading-relaxed text-ink/80 sm:text-base">
          Blokzincir mantığıyla çalışan defterde kayıtlar sonradan fark edilmeden değiştirilemez. Her günün özeti burada
          yayımlanır; giriş yapmadan inceleyebilir, kendi makbuzunuzu da doğrulayabilirsiniz.
        </p>
      </div>

      {error ? <ErrorAlert message={error} onRetry={refresh} /> : null}

      {loading ? (
        <LoadingState label="Şeffaflık verileri yükleniyor…" />
      ) : data ? (
        <TransparencySummaryStrip summary={data.summary} />
      ) : null}

      {/* Makbuz dogrulama araci */}
      <section
        aria-labelledby="receipt-verifier-heading"
        className="space-y-5 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
      >
        <div>
          <h2 id="receipt-verifier-heading" className="text-2xl font-semibold tracking-tight text-deep">
            Makbuz Doğrula
          </h2>
          <p className="mt-1 text-sm text-ink/75">
            Makbuzunuzun değişmediğini kontrol edin. İşlem tarayıcınızda yapılır; makbuz başka yere gönderilmez.
          </p>
        </div>

        <div
          role="note"
          className="rounded-2xl border border-brand/20 bg-support/65 p-4 text-xs font-medium text-deep"
        >
          Makbuz size ait işlem ayrıntısı içerir; paylaşırsanız görünür.
        </div>

        {user ? (
          <div className="space-y-2">
            <label htmlFor="own-receipt-select" className="block text-sm font-medium text-deep">
              Kendi makbuzlarınızdan seçin
            </label>
            {myReceiptsError ? <ErrorAlert message={myReceiptsError} /> : null}
            <div className="flex flex-wrap gap-2">
              <select
                id="own-receipt-select"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="min-w-0 flex-1 rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                <option value="">{myReceipts.length > 0 ? 'Makbuz seçin…' : 'Henüz makbuzunuz yok'}</option>
                {myReceipts.map((item) => (
                  <option key={item.eventId} value={item.eventId}>
                    #{item.seq} · {formatDate(item.day)} · {EVENT_TYPE_LABELS[item.type]} ({formatPoints(item.points)}){' '}
                    {item.closed ? '· Kesinleşti' : '· Gün sonunda kesinleşir'}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!selectedEventId || verifying}
                onClick={() => void loadAndVerifyOwnReceipt(selectedEventId)}
                className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-50"
              >
                {verifying ? 'Doğrulanıyor…' : 'Doğrula'}
              </button>
            </div>
          </div>
        ) : (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-gold/30 bg-gold-soft p-4 text-sm text-deep">
            <span className="min-w-0 flex-1">
              {queryEventId
                ? 'Bu makbuzu görmek için sahibinin giriş yapması gerekir.'
                : 'Makbuzlarınızı listeden seçmek için giriş yapın.'}
            </span>
            <Link
              to="/giris"
              state={{ from: queryEventId ? `/seffaflik?eventId=${encodeURIComponent(queryEventId)}` : '/seffaflik' }}
              className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep"
            >
              Giriş yap
            </Link>
          </p>
        )}

        <div ref={resultRef} tabIndex={-1} role="group" aria-label="Doğrulama sonucu" className="space-y-4 outline-none empty:hidden">
          {verifyError ? <ErrorAlert message={verifyError} /> : null}
          {verifying ? (
            <LoadingState compact label="Makbuz doğrulanıyor…" />
          ) : verifiedReceipt && verifyResult ? (
            <ReceiptVerificationSteps
              receipt={verifiedReceipt}
              result={verifyResult}
              publishedRoot={matchedPublishedRoot}
            />
          ) : null}
        </div>

        <details open={!user} className="rounded-2xl border border-ink/10 px-4 py-1">
            <summary className="cursor-pointer py-3 text-sm font-semibold text-deep">
              Makbuz verisini elle yapıştır
            </summary>
          <form onSubmit={handleVerifySubmit} className="space-y-4 pb-4">
            <div>
              <label htmlFor="receipt-json-input" className="block text-sm font-medium text-deep">
                Makbuz verisi (JSON metni)
              </label>
              <textarea
                id="receipt-json-input"
                rows={6}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{"eventId":"...","seq":1,"type":"EARN","canonical":"...","commitment":"...","hash":"...","prevHash":"...","day":"2026-12-18","merkleRoot":"...","proof":[]}'
                className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas p-3.5 font-mono text-xs text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <button
              type="submit"
              disabled={verifying}
              className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {verifying ? 'Doğrulanıyor…' : 'Makbuzu Doğrula'}
            </button>
          </form>
        </details>
      </section>

      {/* Gunluk kokler listesi */}
      <section aria-labelledby="daily-roots-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="daily-roots-heading" className="text-2xl font-semibold tracking-tight text-deep">
              Günlük Kayıt Özetleri
            </h2>
            <p className="mt-1 text-sm text-ink/75">
              Kapanmış her günün değişmez özeti (Merkle kökü) burada yayımlanır; kişisel veri içermez.
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-1.5 text-xs font-medium text-deep transition hover:bg-support"
          >
            <Icon name="refresh-cw" className="h-3.5 w-3.5" />
            Yenile
          </button>
        </div>

        {data ? <TransparencyDaysList days={data.days} /> : null}
      </section>

      {/* Gizlilik ve kripto-parcalama aciklamasi */}
      <section
        aria-labelledby="privacy-ledger-heading"
        className="grid gap-6 rounded-[var(--radius-card)] border border-ink/10 bg-support/55 p-6 sm:p-8 md:grid-cols-3"
      >
        <h2 id="privacy-ledger-heading" className="sr-only">
          Gizlilik ve defter
        </h2>
        <div>
          <h3 className="text-base font-semibold text-deep">
            Zincirde kişisel veri yok
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-ink/80">
            Defter kayıtlarında adınız, e-postanız veya kullanıcı kimliğiniz yer almaz. Yalnızca olay özetine bağlı tek
            yönlü <strong>HMAC taahhüdü</strong> saklanır.
          </p>
        </div>

        <div>
          <h3 className="text-base font-semibold text-deep">Blokzincir mantığı</h3>
          <p className="mt-2 text-xs leading-relaxed text-ink/80">
            Her olay önceki olayın özetiyle zincirlenir ve gün sonunda Merkle ağacıyla tek bir 256-bit köke bağlanır.
            Geçmişte tek bir baytın değiştirilmesi kök eşleşmesini bozar.
          </p>
        </div>

        <div>
          <h3 className="text-base font-semibold text-deep">Kripto-parçalama ile silme hakkı</h3>
          <p className="mt-2 text-xs leading-relaxed text-ink/80">
            KVKK md. 7 kapsamında verilerinizi sildiğinizde kişisel bilgilerinizle birlikte taahhüt anahtarınız da kalıcı
            olarak silinir; defterdeki taahhütler artık hiçbir kişiyle ilişkilendirilemez.
          </p>
        </div>
      </section>
    </div>
  );
}
