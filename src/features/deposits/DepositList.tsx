import { DemoTag } from '../../components/ui/feedback.tsx';
import { formatCo2e, formatDate, formatKg, formatPoints } from '../../services/format.ts';
import type { Deposit, DepositStatus, WeightSource } from '../../services/types.ts';

const status: Record<DepositStatus, { label: string; className: string }> = {
  PENDING: { label: 'BEKLİYOR', className: 'bg-support text-deep ring-1 ring-ink/30' },
  VERIFIED: { label: 'DOĞRULANDI', className: 'bg-brand text-white' },
  REJECTED: { label: 'REDDEDİLDİ', className: 'bg-white text-danger ring-1 ring-danger' },
};

const sourceLabel: Record<WeightSource, string> = {
  MANUAL: 'görevli tartımı',
  SCALE: 'bağlı tartı',
  SIMULATED: 'simüle ağırlık',
};

export const isDemoDeposit = (d: Deposit): boolean => d.isDemo || d.weightSource === 'SIMULATED';

export function DepositList({ deposits }: { deposits: Deposit[] }) {
  return (
    <ul className="divide-y divide-ink/15 rounded-xl bg-white px-4 shadow-sm ring-1 ring-ink/10">
      {deposits.map((d) => (
        <li key={d.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3">
          <div className="min-w-0">
            <p className="font-semibold text-deep">
              {d.wasteType.name}, {formatKg(d.verifiedWeightKg ?? d.declaredWeightKg)}{' '}
              {isDemoDeposit(d) ? <DemoTag /> : null}
            </p>
            <p className="text-sm text-ink/80">
              {d.collectionPoint.name} · {formatDate(d.createdAt)}
              {d.verifiedWeightKg == null ? ' · beyan edilen ağırlık' : null}
              {d.weightSource ? ` · ${sourceLabel[d.weightSource]}` : null}
            </p>
            {d.status === 'REJECTED' && d.rejectReason ? (
              <p className="mt-1 text-sm break-words text-danger">Gerekçe: {d.rejectReason}</p>
            ) : null}
          </div>
          <div className="text-right">
            <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${status[d.status].className}`}>
              {status[d.status].label}
            </span>
            {d.status === 'VERIFIED' && d.points != null ? (
              <p className="mt-1 text-sm font-semibold text-brand">{formatPoints(d.points)}</p>
            ) : null}
            {d.status === 'VERIFIED' && d.co2eAvoidedKg != null ? (
              <p className="text-sm text-ink/80">tahmini {formatCo2e(d.co2eAvoidedKg)}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
