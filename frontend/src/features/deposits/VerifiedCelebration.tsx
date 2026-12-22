import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../app/AuthContext.tsx';
import { DemoBadge, isDemoDeposit } from '../../components/ui/Badges.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { LeafBurst } from '../../components/ui/LeafBurst.tsx';
import { formatCo2e, formatKg, formatPoints } from '../../services/format.ts';
import type { Deposit } from '../../services/types.ts';
import { trackVerified } from './verifiedWatch.ts';

/** Kutlama karti. Degerler sunucudan gelir; gelmeyen deger yazilmaz. */
export function CelebrationCard({ deposit, onClose }: { deposit: Deposit; onClose: () => void }) {
  const hasPoints = deposit.points != null && deposit.points > 0;
  return (
    <section
      role="status"
      className="pop-in relative overflow-hidden rounded-[var(--radius-card)] bg-forest p-6 text-white shadow-[var(--shadow-card)] sm:p-8"
    >
      <LeafBurst />
      <div className="relative flex flex-wrap items-center justify-between gap-5">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-accent">
            <Icon name="circle-check" className="h-5 w-5" />
            Tesliminiz doğrulandı
            {isDemoDeposit(deposit) ? <DemoBadge /> : null}
          </p>
          <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums">
            {hasPoints ? `+${formatPoints(deposit.points!)}` : 'Teşekkürler!'}
          </p>
          <p className="mt-2 text-sm text-white/85">
            {deposit.wasteType.name}
            {deposit.verifiedWeightKg != null ? ` · ${formatKg(deposit.verifiedWeightKg)}` : ''}
            {deposit.co2eAvoidedKg != null ? ` · önlenen emisyon ${formatCo2e(deposit.co2eAvoidedKg)} (tahmini)` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasPoints ? (
            <Link
              to="/magaza"
              className="inline-flex min-h-11 items-center gap-2 rounded-action bg-accent px-5 text-sm font-semibold text-deep transition hover:bg-white"
            >
              <Icon name="gift" className="h-4 w-4" />
              Ödüllere bak
            </Link>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-action border border-white/35 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Kapat
          </button>
        </div>
      </div>
    </section>
  );
}

/** Bekleyen teslim dogrulaninca bir kez kutlar (sayfa acikken veya kullanici sayfaya donunce). */
export function VerifiedCelebration({ deposits }: { deposits: Deposit[] | null }) {
  const { user, mode } = useAuth();
  const [queue, setQueue] = useState<Deposit[]>([]);
  const userKey = user ? `${mode}:${user.id}` : null;

  useEffect(() => {
    if (!userKey || !deposits) return;
    const fresh = trackVerified(userKey, deposits);
    if (fresh.length > 0) setQueue((prev) => [...prev, ...fresh]);
  }, [userKey, deposits]);

  const current = queue[0];
  const currentId = current?.id;
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Kullanici o sirada form dolduruyorsa ekran yerinden oynatilmaz.
    if (!currentId || document.activeElement?.matches('input, select, textarea')) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cardRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [currentId]);

  if (!current) return null;
  return (
    <div ref={cardRef}>
      <CelebrationCard
        key={current.id}
        deposit={current}
        onClose={() => {
          setQueue((prev) => prev.slice(1));
          document.getElementById('icerik')?.focus({ preventScroll: true });
        }}
      />
    </div>
  );
}
