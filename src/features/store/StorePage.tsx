import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { REWARD_TYPE_LABELS } from '../../components/ui/Badges.tsx';
import { CopyButton } from '../../components/ui/CopyButton.tsx';
import { VoucherDetails } from '../../components/ui/VoucherDetails.tsx';
import { CountUp } from '../../components/ui/CountUp.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { LeafBurst } from '../../components/ui/LeafBurst.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useReveal } from '../../hooks/useReveal.ts';
import { ApiError, api, errorMessage } from '../../services/api.ts';
import { formatDate, formatNumber, formatPoints } from '../../services/format.ts';
import type { Redemption, RewardOffer, RewardType } from '../../services/types.ts';
import { parseSubscriberRef } from '../../services/validation.ts';

const REWARD_ICONS: Record<RewardType, IconName> = {
  DISCOUNT_CODE: 'ticket-percent',
  GIFT_CARD: 'gift',
  UTILITY_BILL: 'receipt-text',
};

async function loadStoreData() {
  const [offers, loyalty] = await Promise.all([api.rewardOffers(), api.myLoyalty()]);
  return { offers, loyalty };
}

function redeemErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    // Sonuc belirsiz; ayni anahtarla tekrar denemek ikinci kez puan dusmez.
    if (err.status === 0 || err.status >= 500) {
      return 'İşlemin sonucu alınamadı. Bu sayfadan ayrılmadan tekrar deneyin; puanınız iki kez düşmez.';
    }
    if (err.message) return err.message;
    if (err.status === 409) return 'Yetersiz bakiye, stok tükendi veya işlem çakışması oluştu.';
    if (err.status === 422) return 'Bu ödül kategorisi şu anda kullanıma kapalıdır.';
  }
  return errorMessage(err);
}

export function StoreOfferCard({
  offer,
  balance,
  onSelect,
}: {
  offer: RewardOffer;
  balance: number | null;
  onSelect?: (offer: RewardOffer) => void;
}) {
  const outOfStock = offer.enabled && offer.stock <= 0;
  const insufficient = offer.enabled && balance !== null && balance < offer.pointCost;
  const unavailable = !offer.enabled || outOfStock;

  return (
    <article
      className={`flex flex-col justify-between rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-card)] transition ${
        !offer.enabled
          ? 'border-ink/10 bg-ink/5 text-ink/70'
          : 'border-ink/10 bg-white'
      }`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-brand">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${offer.enabled ? 'bg-gold-soft text-gold' : 'bg-ink/5 text-ink/75'}`}>
              <Icon name={offer.enabled ? REWARD_ICONS[offer.type] : 'lock'} className="h-5 w-5" />
            </span>
            {offer.partnerName}
          </span>
          <span className="rounded-full border border-ink/10 bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink/80">
            {REWARD_TYPE_LABELS[offer.type]}
          </span>
        </div>

        <div>
          <h2 className="text-lg font-semibold tracking-tight text-deep">{offer.title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink/75">{offer.description}</p>
        </div>

        {!offer.enabled ? (
          <p className="rounded-2xl border border-ink/10 bg-white/80 p-3 text-xs text-ink/80">
            {offer.disabledReason ?? 'Bu teklif şu anda kullanıma kapalıdır.'}
          </p>
        ) : null}
      </div>

      <div className="mt-6 space-y-3 border-t border-ink/10 pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-2xl font-semibold tracking-tight text-brand">
            {formatPoints(offer.pointCost)}
          </span>
          <span className="text-xs text-ink/70">
            {outOfStock ? 'Stok tükendi' : `Stok: ${offer.stock}`} · Son: {formatDate(offer.validUntil)}
          </span>
        </div>

        {insufficient && !outOfStock && balance !== null ? (
          <div className="space-y-1.5">
            <p className="flex justify-between text-xs text-ink/80">
              <span>Bu ödüle ilerlemeniz</span>
              <span className="font-semibold tabular-nums text-gold">
                {formatNumber(balance)} / {formatPoints(offer.pointCost)}
              </span>
            </p>
            <div
              role="progressbar"
              aria-label={`${offer.title} için puan ilerlemesi`}
              aria-valuemin={0}
              aria-valuenow={balance}
              aria-valuemax={offer.pointCost}
              className="h-2 overflow-hidden rounded-full bg-gold-soft"
            >
              <div
                className="grow-x h-full rounded-full bg-gold"
                style={{ width: `${Math.min(100, Math.max(0, (balance / offer.pointCost) * 100))}%` }}
              />
            </div>
          </div>
        ) : null}

        <button
          type="button"
          disabled={unavailable || insufficient}
          onClick={() => onSelect?.(offer)}
          className="w-full rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:bg-ink/20 disabled:text-ink/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {!offer.enabled
            ? 'Şu An Kapalı'
            : outOfStock
              ? 'Stok Tükendi'
              : insufficient
                ? 'Puanınız yetmiyor'
                : 'Kullan'}
        </button>
        {insufficient && !outOfStock ? (
          <p className="text-center text-xs text-ink/75">
            <Link to="/teslim" className="font-semibold text-brand underline underline-offset-2 hover:text-deep">
              Teslim yaparak puan kazanın
            </Link>
          </p>
        ) : null}
      </div>
    </article>
  );
}

interface PendingAttempt {
  offer: RewardOffer;
  idempotencyKey: string;
}

/**
 * Kesin sonuc: sunucu istegi isleyip reddetti (4xx; 408/429 gecici sayilir). Ag hatasi (status 0)
 * ve 5xx'te sonuc belirsizdir; ayni anahtarla tekrar denemek cift harcamayi onler.
 */
export function isDefinitiveRedeemFailure(err: unknown): boolean {
  return err instanceof ApiError && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429;
}

/** Teklif kimligine gore idempotencyKey tutar; yalniz kesin sonucta unutulur. */
export function createIdempotencyKeys(newKey: () => string = () => crypto.randomUUID()) {
  const keys = new Map<string, string>();
  return {
    keyFor(offerId: string): string {
      let key = keys.get(offerId);
      if (!key) {
        key = newKey();
        keys.set(offerId, key);
      }
      return key;
    },
    forget(offerId: string): void {
      keys.delete(offerId);
    },
  };
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Abone/tesisat no alani: numara saklanmaz, yalniz son 4 hane maske olarak gosterilir. */
export function SubscriberField({
  value,
  error,
  onChange,
}: {
  value: string;
  error: string | null;
  onChange: (next: string) => void;
}) {
  return (
    <div>
      <label htmlFor="subscriber-ref" className="block text-sm font-medium text-deep">
        Abone / tesisat no
      </label>
      <input
        id="subscriber-ref"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={24}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'subscriber-ref-error subscriber-ref-help' : 'subscriber-ref-help'}
        placeholder="6-20 rakam"
        className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
      />
      <p id="subscriber-ref-help" className="mt-1 text-xs text-ink/75">
        Numaranız saklanmaz, yalnız son 4 hane gösterilir.
      </p>
      {error ? (
        <p id="subscriber-ref-error" role="alert" className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function StorePage() {
  const { data, error, loading, refresh } = useResource(loadStoreData);
  const [attempt, setAttempt] = useState<PendingAttempt | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Redemption | null>(null);
  const [subscriberRef, setSubscriberRef] = useState('');
  const [subscriberError, setSubscriberError] = useState<string | null>(null);
  const keysRef = useRef<ReturnType<typeof createIdempotencyKeys> | null>(null);
  keysRef.current ??= createIdempotencyKeys();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const completedRef = useReveal<HTMLElement>(completed);

  function openConfirm(offer: RewardOffer) {
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRedeemError(null);
    setCompleted(null);
    setSubscriberRef('');
    setSubscriberError(null);
    setAttempt({ offer, idempotencyKey: keysRef.current!.keyFor(offer.id) });
  }

  function closeConfirm() {
    if (redeeming) return;
    setAttempt(null);
    setRedeemError(null);
    setSubscriberRef('');
    setSubscriberError(null);
  }

  // Pencere acilinca abone alanina, yoksa Vazgec'e odak: Enter yanlislikla puan harcamaz. Kapaninca tetikleyene don.
  const dialogOpen = attempt !== null;
  useEffect(() => {
    if (!dialogOpen) return;
    (dialogRef.current?.querySelector<HTMLElement>('#subscriber-ref') ?? cancelButtonRef.current)?.focus();
    document.body.style.overflow = 'hidden';
    const trigger = triggerRef.current;
    return () => {
      document.body.style.overflow = '';
      if (trigger?.isConnected) trigger.focus();
    };
  }, [dialogOpen]);

  function handleDialogKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeConfirm();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  async function handleConfirmRedeem() {
    if (!attempt || redeeming) return;
    let ref: string | undefined;
    if (attempt.offer.type === 'UTILITY_BILL') {
      const parsed = parseSubscriberRef(subscriberRef);
      if (!parsed.ok) {
        setSubscriberError(parsed.error);
        document.getElementById('subscriber-ref')?.focus();
        return;
      }
      ref = parsed.value;
    }
    setSubscriberError(null);
    setRedeeming(true);
    setRedeemError(null);
    try {
      // Tekrar denemede ayni idempotencyKey kullanilir.
      const redemption = await api.redeemOffer(attempt.offer.id, {
        idempotencyKey: attempt.idempotencyKey,
        ...(ref ? { subscriberRef: ref } : {}),
      });
      keysRef.current!.forget(attempt.offer.id);
      setCompleted(redemption);
      setAttempt(null);
      setSubscriberRef('');
      refresh();
    } catch (err: unknown) {
      if (isDefinitiveRedeemFailure(err)) keysRef.current!.forget(attempt.offer.id);
      setRedeemError(redeemErrorMessage(err));
    } finally {
      setRedeeming(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">Ödül Mağazası</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-deep sm:text-4xl">
            Puanlarınızı Yerel Faydaya Dönüştürün
          </h1>
          <p className="mt-2 text-sm text-ink/80 max-w-2xl">
            Doğrulanmış organik atık teslimlerinden kazandığınız puanlarla indirim kodu, hediye çeki veya fatura
            indirimi kuponu alın. Kuponu partner kendi sisteminde uygular; WASTE nakit ödemez.
          </p>
        </div>

        {data ? (
          <div className="forest-panel flex w-full items-center justify-between gap-4 rounded-[var(--radius-card)] px-6 py-4 sm:w-auto sm:flex-col sm:items-end sm:gap-0">
            <span className="text-xs text-white/85">Mevcut Bakiyeniz</span>
            <span className="text-3xl font-semibold tabular-nums tracking-tight text-gold-bright">
              <CountUp value={data.loyalty.balance} format={formatPoints} />
            </span>
          </div>
        ) : null}
      </div>

      <div
        role="note"
        className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-4 text-xs text-ink/80 shadow-[var(--shadow-card)]"
      >
        <strong className="font-semibold text-deep">Kullanım Koşulu: </strong>
        Puanlar nakde çevrilmez, devredilmez, 12 ay geçerlidir.
      </div>

      {/* Basarili harcama sonucu — kod buyuk gosterilir */}
      {completed ? (
        <section
          ref={completedRef}
          tabIndex={-1}
          role="status"
          className="pop-in relative space-y-4 rounded-[var(--radius-card)] border border-brand/30 bg-support p-6 outline-none sm:p-8"
        >
          <LeafBurst />
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">Harcama Tamamlandı</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-deep">
                {completed.offer.partnerName} — {completed.offer.title}
              </h2>
              <p className="mt-1 text-xs text-ink/80">
                Harcanan: {formatPoints(completed.pointCost)} · Kodunuz Cüzdanım sayfasında da saklanır.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCompleted(null)}
              className="rounded-full border border-ink/15 bg-white px-3.5 py-1.5 text-xs font-medium text-deep hover:bg-canvas"
            >
              Kapat
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/20 bg-white p-5">
            <code className="font-mono text-2xl font-semibold tracking-widest text-deep sm:text-3xl">
              {completed.code}
            </code>
            <CopyButton value={completed.code} label="Kodu Kopyala" />
          </div>

          {completed.voucher ? <VoucherDetails voucher={completed.voucher} /> : null}

          <div className="flex flex-wrap gap-3 text-xs">
            <Link to="/cuzdan" className="font-semibold text-brand underline hover:text-deep">
              Cüzdanımda gör
            </Link>
            <Link
              to={`/seffaflik?eventId=${encodeURIComponent(completed.eventId)}`}
              className="font-semibold text-brand underline hover:text-deep"
            >
              Harcama makbuzunu doğrula
            </Link>
          </div>
        </section>
      ) : null}

      {error ? <ErrorAlert message={error} onRetry={refresh} /> : null}

      {loading ? (
        <LoadingState label="Ödül teklifleri yükleniyor…" />
      ) : data ? (
        data.offers.length === 0 ? (
          <EmptyState
            title="Şu an aktif teklif yok"
            description="Yeni anlaşmalı indirim kodları eklendiğinde burada listelenecektir."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.offers.map((offer) => (
              <StoreOfferCard
                key={offer.id}
                offer={offer}
                balance={data.loyalty.balance}
                onSelect={openConfirm}
              />
            ))}
          </div>
        )
      ) : null}

      {/* Onay penceresi */}
      {attempt ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="redeem-dialog-title"
          ref={dialogRef}
          tabIndex={-1}
          onKeyDown={handleDialogKeyDown}
          className="fixed inset-0 z-50 flex items-start justify-center bg-deep/55 sm:items-center p-4 outline-none"
        >
          <div className="dialog-panel max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto space-y-5 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-xl">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                {attempt.offer.partnerName}
              </p>
              <h2 id="redeem-dialog-title" className="mt-1 text-xl font-semibold tracking-tight text-deep">
                {attempt.offer.title}
              </h2>
              <p className="mt-2 text-sm text-ink/80">
                Bu teklif için hesabınızdan <strong>{formatPoints(attempt.offer.pointCost)}</strong> düşülecektir.
                Puanlar nakde çevrilmez ve işlem sonrası iade edilmez.
              </p>
            </div>

            {attempt.offer.type === 'UTILITY_BILL' ? <SubscriberField value={subscriberRef} error={subscriberError} onChange={(next) => { setSubscriberRef(next); setSubscriberError(null); }} /> : null}

            {redeemError ? <ErrorAlert message={redeemError} /> : null}

            <div className="flex flex-wrap justify-end gap-2.5 pt-2">
              <button
                ref={cancelButtonRef}
                type="button"
                aria-disabled={redeeming}
                onClick={closeConfirm}
                className="rounded-full border border-ink/15 bg-white px-5 py-2 text-sm font-semibold text-deep transition hover:bg-support aria-disabled:opacity-50"
              >
                Vazgeç
              </button>
              <button
                type="button"
                aria-disabled={redeeming}
                onClick={() => void handleConfirmRedeem()}
                className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-deep aria-disabled:opacity-50"
              >
                {redeeming ? 'İşleniyor…' : `${formatPoints(attempt.offer.pointCost)} ile Onayla`}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
