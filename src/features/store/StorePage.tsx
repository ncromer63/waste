import { useState } from 'react';
import { Link } from 'react-router';
import { REWARD_TYPE_LABELS } from '../../components/ui/Badges.tsx';
import { CopyButton } from '../../components/ui/CopyButton.tsx';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/Feedback.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { ApiError, api, errorMessage } from '../../services/api.ts';
import { formatDate, formatPoints } from '../../services/format.ts';
import type { Redemption, RewardOffer } from '../../services/types.ts';

async function loadStoreData() {
  const [offers, loyalty] = await Promise.all([api.rewardOffers(), api.myLoyalty()]);
  return { offers, loyalty };
}

function redeemErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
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
          <span className="text-xs font-semibold uppercase tracking-wider text-brand">
            {offer.partnerName}
          </span>
          <span className="rounded-full border border-ink/10 bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink/80">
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

        <button
          type="button"
          disabled={unavailable}
          onClick={() => onSelect?.(offer)}
          className="w-full rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-deep disabled:cursor-not-allowed disabled:bg-ink/20 disabled:text-ink/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {!offer.enabled
            ? 'Şu An Kapalı'
            : outOfStock
              ? 'Stok Tükendi'
              : insufficient
                ? `Kullan (Yetersiz bakiye)`
                : 'Kullan'}
        </button>
      </div>
    </article>
  );
}

interface PendingAttempt {
  offer: RewardOffer;
  idempotencyKey: string;
}

export function StorePage() {
  const { data, error, loading, refresh } = useResource(loadStoreData);
  const [attempt, setAttempt] = useState<PendingAttempt | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Redemption | null>(null);

  function openConfirm(offer: RewardOffer) {
    setRedeemError(null);
    setCompleted(null);
    setAttempt({ offer, idempotencyKey: crypto.randomUUID() });
  }

  function closeConfirm() {
    if (redeeming) return;
    setAttempt(null);
    setRedeemError(null);
  }

  async function handleConfirmRedeem() {
    if (!attempt || redeeming) return;
    setRedeeming(true);
    setRedeemError(null);
    try {
      // Tekrar denemede ayni idempotencyKey kullanilir.
      const redemption = await api.redeemOffer(attempt.offer.id, {
        idempotencyKey: attempt.idempotencyKey,
      });
      setCompleted(redemption);
      setAttempt(null);
      refresh();
    } catch (err: unknown) {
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
            Puanlarını Yerel Faydaya Dönüştür
          </h1>
          <p className="mt-2 text-sm text-ink/80">
            Doğrulanmış organik atık teslimlerinden kazandığınız puanlarla tek kullanımlık indirim kodları alın.
          </p>
        </div>

        {data ? (
          <div className="rounded-[var(--radius-card)] border border-brand/20 bg-support/65 px-5 py-3 text-right">
            <span className="block text-xs text-ink/75">Mevcut Bakiyeniz</span>
            <span className="text-2xl font-semibold tracking-tight text-brand">
              {formatPoints(data.loyalty.balance)}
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
          role="status"
          className="space-y-4 rounded-[var(--radius-card)] border border-brand/30 bg-support/70 p-6 sm:p-8"
        >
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-deep/40 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md space-y-5 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-xl">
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

            {redeemError ? <ErrorAlert message={redeemError} /> : null}

            <div className="flex flex-wrap justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={redeeming}
                onClick={closeConfirm}
                className="rounded-full border border-ink/15 bg-white px-5 py-2 text-sm font-semibold text-deep transition hover:bg-support disabled:opacity-50"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={redeeming}
                onClick={() => void handleConfirmRedeem()}
                className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-50"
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
