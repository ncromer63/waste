import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { EVENT_TYPE_LABELS } from '../../components/ui/Badges.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { VoucherDetails } from '../../components/ui/VoucherDetails.tsx';
import { CopyButton } from '../../components/ui/CopyButton.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { api, errorMessage } from '../../services/api.ts';
import { formatDate, formatDateTime, formatKg, formatPoints, formatSignedPoints } from '../../services/format.ts';
import type {
  Loyalty,
  LoyaltyLevel,
  MyLimits,
  ReceiptSummary,
  Redemption,
} from '../../services/types.ts';

const LEVEL_META: Record<LoyaltyLevel, { label: string; subtitle: string }> = {
  FIDAN: { label: 'Fidan', subtitle: 'Başlangıç seviyesi' },
  FILIZ: { label: 'Filiz', subtitle: 'Düzenli katkı seviyesi' },
  AGAC: { label: 'Ağaç', subtitle: 'Güçlü etki seviyesi' },
  ORMAN: { label: 'Orman', subtitle: 'En yüksek etki seviyesi' },
};

function LevelIcon({ level }: { level: LoyaltyLevel }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-6 w-6 text-brand"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {level === 'FIDAN' ? (
        <>
          <path d="M12 20v-8" />
          <path d="M12 12c0-4 3-6 7-6 0 4-2 7-7 6Z" />
        </>
      ) : level === 'FILIZ' ? (
        <>
          <path d="M12 20v-9" />
          <path d="M12 13c0-4 3-6 7-6 0 4-2 7-7 6Z" />
          <path d="M12 15c0-3-2.5-5-6-5 0 3.5 2 5.5 6 5Z" />
        </>
      ) : level === 'AGAC' ? (
        <>
          <path d="M12 21v-7" />
          <path d="M12 3l6 8h-3l4 5H5l4-5H6l6-8Z" />
        </>
      ) : (
        <>
          <path d="M7 21v-5" />
          <path d="M17 21v-5" />
          <path d="M12 21v-7" />
          <path d="M7 8l4 8H3l4-8Z" />
          <path d="M17 8l4 8h-8l4-8Z" />
          <path d="M12 3l4.5 9h-9L12 3Z" />
        </>
      )}
    </svg>
  );
}

export function LoyaltyCard({ loyalty }: { loyalty: Loyalty }) {
  const meta = LEVEL_META[loyalty.level];
  const nextMeta = loyalty.nextLevel ? LEVEL_META[loyalty.nextLevel] : null;
  const pct =
    loyalty.nextLevelKg !== null && loyalty.nextLevelKg > 0
      ? Math.min(100, Math.round((loyalty.verifiedKg / loyalty.nextLevelKg) * 100))
      : 100;

  return (
    <section
      aria-label="Sadakat seviyesi ve puan bakiyesi"
      className="space-y-6 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-support">
            <LevelIcon level={loyalty.level} />
          </div>
          <div>
            <p className="text-xs text-ink/75">{meta.subtitle}</p>
            <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-deep">{meta.label} Seviyesi</h2>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/magaza"
            className="rounded-full border border-brand/25 bg-support px-5 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand hover:text-white"
          >
            Ödül Mağazası
          </Link>
          <Link
            to="/vatandas"
            className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold text-deep transition hover:bg-support"
          >
            Etki Özeti
          </Link>
        </div>
      </div>

      {/* Seviye ilerleme cubugu */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-deep">
            Doğrulanmış atık: {formatKg(loyalty.verifiedKg)}
            {loyalty.nextLevelKg !== null ? ` / ${formatKg(loyalty.nextLevelKg)}` : ''}
          </span>
          <span className="text-ink/75">
            {nextMeta && loyalty.nextLevelKg !== null
              ? `Sonraki seviye: ${nextMeta.label} (${formatKg(loyalty.nextLevelKg)})`
              : 'En yüksek seviyedesiniz'}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Seviye ilerlemesi"
          aria-valuemin={0}
          aria-valuenow={loyalty.verifiedKg}
          aria-valuemax={loyalty.nextLevelKg ?? loyalty.verifiedKg}
          className="h-2.5 w-full overflow-hidden rounded-full bg-support"
        >
          <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Bakiye, omur boyu, 30 gun icinde dolacak puan */}
      <div className="grid gap-4 border-t border-ink/10 pt-5 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium text-ink/70">Kullanılabilir Bakiye</p>
          <p className="mt-1.5 text-3xl font-semibold tracking-tight text-brand">
            {formatPoints(loyalty.balance)}
          </p>
          <p className="mt-1 text-xs text-ink/70">Parasal değeri yoktur; nakde çevrilmez.</p>
        </div>

        <div>
          <p className="text-xs font-medium text-ink/70">Ömür Boyu Doğrulanmış</p>
          <p className="mt-1.5 text-3xl font-semibold tracking-tight text-deep">
            {formatKg(loyalty.verifiedKg)}
          </p>
          <p className="mt-1 text-xs text-ink/70">Seviye yalnızca doğrulanmış kg eşiğine göredir.</p>
        </div>

        <div>
          <p className="text-xs font-medium text-ink/70">30 Gün İçinde Dolacak Puan</p>
          <p className="mt-1.5 text-3xl font-semibold tracking-tight text-deep">
            {formatPoints(loyalty.expiringPoints)}
          </p>
          <p className="mt-1 text-xs text-ink/70">
            {loyalty.expiringPoints > 0 && loyalty.expiringAt
              ? `Son tarih: ${formatDate(loyalty.expiringAt)}`
              : 'Yakında süresi dolacak puan yok.'}
          </p>
        </div>
      </div>
    </section>
  );
}

function LimitBar({ label, usedKg, maxKg, extra }: { label: string; usedKg: number; maxKg: number; extra?: string }) {
  const remaining = Math.max(0, maxKg - usedKg);
  const pct = maxKg > 0 ? Math.min(100, Math.round((usedKg / maxKg) * 100)) : 100;
  const full = remaining <= 0;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs font-medium text-ink/70">{label}</p>
        <p className="text-xs font-semibold text-deep">
          {formatKg(usedKg)} / {formatKg(maxKg)}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} kullanımı`}
        aria-valuemin={0}
        aria-valuenow={Math.min(usedKg, maxKg)}
        aria-valuemax={maxKg}
        className="h-2.5 w-full overflow-hidden rounded-full bg-support"
      >
        <div className={`h-full rounded-full transition-[width] ${full ? 'bg-danger' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-ink/70">
        {full ? 'Sınıra ulaşıldı; yeni teslimler puan kazandırmaz.' : `Kalan: ${formatKg(remaining)}`}
        {extra ? ` · ${extra}` : ''}
      </p>
    </div>
  );
}

/** Puanlanabilir kg sinirlari (sunucudan gelir; burada hesap yapilmaz, yalniz kalan gosterilir). */
export function LimitsCard({ limits }: { limits: MyLimits }) {
  return (
    <section
      aria-label="Puanlanabilir kg sınırları"
      className="space-y-4 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]"
    >
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-deep">Puanlanabilir kg sınırlarım</h2>
        <p className="mt-1 text-xs text-ink/75">
          Hane gerçekliğine göre üst sınır var; sınırın üstündeki teslim kaydedilir ve iklim etkisine sayılır ama puan
          kazandırmaz.
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <LimitBar
          label="Bugün"
          usedKg={limits.day.usedKg}
          maxKg={limits.day.maxKg}
          extra={`${limits.day.deposits} / ${limits.day.maxDeposits} teslim`}
        />
        <LimitBar label="Bu hafta" usedKg={limits.week.usedKg} maxKg={limits.week.maxKg} />
        <LimitBar label="Bu ay" usedKg={limits.month.usedKg} maxKg={limits.month.maxKg} />
      </div>
    </section>
  );
}

/** Makbuz satiri. Puan isareti sunucudan gelen degerin kendisinden alinir (harcama negatif gelir). */
export function ReceiptRow({ item }: { item: ReceiptSummary }) {
  return (
    <article className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-ink/10 bg-white p-4 shadow-[var(--shadow-card)]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-deep">{EVENT_TYPE_LABELS[item.type]}</span>
          <span className="font-mono text-xs text-ink/75">#{item.seq}</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              item.closed ? 'bg-support text-brand' : 'bg-ink/5 text-ink/75'
            }`}
          >
            {item.closed ? 'Kesinleşti' : 'Gün sonunda kesinleşir'}
          </span>
        </div>
        <p className="mt-1 text-xs text-ink/70">
          {formatDateTime(item.createdAt)} · Kayıt günü: {formatDate(item.day)}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <span data-testid="receipt-points" className="text-sm font-semibold text-brand">
          {formatSignedPoints(item.points)}
        </span>
        <Link
          to={`/seffaflik?eventId=${encodeURIComponent(item.eventId)}`}
          className="rounded-full border border-brand/25 bg-support/60 px-3.5 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand hover:text-white"
        >
          Doğrula
        </Link>
      </div>
    </article>
  );
}

async function loadWalletInitial() {
  const [loyalty, receiptsPage, redemptions, limits] = await Promise.all([
    api.myLoyalty(),
    api.myReceipts(undefined, 10),
    api.myRedemptions(),
    // Sinir karti yardimci bilgidir; alinamazsa cuzdan yine acilir.
    api.myLimits().catch(() => null),
  ]);
  return { loyalty, receiptsPage, redemptions, limits };
}

export function WalletPage() {
  const { data, error, loading, refresh } = useResource(loadWalletInitial);

  const [extraItems, setExtraItems] = useState<ReceiptSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setExtraItems([]);
    setNextCursor(data.receiptsPage.nextCursor);
    setMoreError(null);
  }, [data]);

  const allReceipts = data ? [...data.receiptsPage.items, ...extraItems] : [];

  async function handleLoadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await api.myReceipts(nextCursor, 10);
      setExtraItems((prev) => [...prev, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (err: unknown) {
      setMoreError(errorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">Cüzdanım</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-deep sm:text-4xl">
            Seviye, Makbuzlar ve Harcamalar
          </h1>
          <p className="mt-2 text-sm text-ink/80">
            Puanınızı, makbuzlarınızı ve ödül kodlarınızı burada görürsünüz.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/teslim"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep"
          >
            <Icon name="package-plus" className="h-4 w-4" />
            Yeni teslim oluştur
          </Link>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-2.5 text-sm font-medium text-deep transition hover:bg-support"
          >
            <Icon name="refresh-cw" className="h-3.5 w-3.5" />
            Yenile
          </button>
        </div>
      </div>

      {error ? <ErrorAlert message={error} onRetry={refresh} /> : null}

      {loading ? (
        <LoadingState label="Cüzdan verileri yükleniyor…" />
      ) : data ? (
        <>
          <LoyaltyCard loyalty={data.loyalty} />
          {data.limits ? <LimitsCard limits={data.limits} /> : null}

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Makbuzlar listesi */}
            <section aria-labelledby="receipts-heading" className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 id="receipts-heading" className="text-xl font-semibold tracking-tight text-deep">
                  Makbuzlarım
                </h2>
                <Link to="/seffaflik" className="text-xs font-semibold text-brand underline hover:text-deep">
                  Doğrulama aracı
                </Link>
              </div>

              <div
                role="note"
                className="rounded-2xl border border-brand/20 bg-support/65 p-3.5 text-xs font-medium text-deep"
              >
                Makbuz size ait işlem ayrıntısı içerir; paylaşırsanız görünür.
              </div>

              {allReceipts.length === 0 ? (
                <EmptyState
                  title="Henüz makbuzunuz yok"
                  description="Teslimleriniz doğrulandığında veya puan harcadığınızda makbuzlarınız burada oluşur."
                  actionTo="/teslim"
                  actionLabel="Teslim Oluştur"
                />
              ) : (
                <div className="space-y-2.5">
                  {allReceipts.map((item) => (
                    <ReceiptRow key={item.eventId} item={item} />
                  ))}

                  {moreError ? <ErrorAlert message={moreError} /> : null}

                  {nextCursor ? (
                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        disabled={loadingMore}
                        onClick={() => void handleLoadMore()}
                        className="rounded-full border border-ink/15 bg-white px-5 py-2 text-xs font-semibold text-deep transition hover:bg-support disabled:opacity-50"
                      >
                        {loadingMore ? 'Yükleniyor…' : 'Daha fazla göster'}
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </section>

            {/* Harcamalar listesi */}
            <section aria-labelledby="redemptions-heading" className="space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 id="redemptions-heading" className="text-xl font-semibold tracking-tight text-deep">
                  Harcamalarım
                </h2>
                <Link to="/magaza" className="text-xs font-semibold text-brand underline hover:text-deep">
                  Mağazaya git
                </Link>
              </div>

              {data.redemptions.length === 0 ? (
                <EmptyState
                  title="Henüz harcamanız yok"
                  description="Kazandığınız puanları Ödül Mağazası’ndaki indirim kodlarıyla kullanabilirsiniz."
                  actionTo="/magaza"
                  actionLabel="Teklifleri Gör"
                />
              ) : (
                <div className="space-y-3">
                  {data.redemptions.map((r: Redemption) => (
                    <article
                      key={r.id}
                      className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-5 shadow-[var(--shadow-card)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-brand">{r.offer.partnerName}</p>
                          <h3 className="font-semibold text-deep">{r.offer.title}</h3>
                        </div>
                        <span className="text-xs font-semibold text-deep">-{formatPoints(r.pointCost)}</span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-support/70 px-3.5 py-2.5">
                        <code className="font-mono text-sm font-semibold tracking-wider text-deep">{r.code}</code>
                        <CopyButton value={r.code} label="Kodu kopyala" />
                      </div>

                      {r.voucher ? <VoucherDetails voucher={r.voucher} /> : null}

                      <div className="mt-3 flex items-center justify-between text-xs text-ink/70">
                        <span>{formatDateTime(r.createdAt)}</span>
                        <Link
                          to={`/seffaflik?eventId=${encodeURIComponent(r.eventId)}`}
                          className="font-medium text-brand underline hover:text-deep"
                        >
                          Makbuzu doğrula
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
