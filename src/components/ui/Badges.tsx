import type { Deposit, DepositStatus, Quality, Role, WeightSource } from '../../services/types.ts';
import { Icon, type IconName } from './Icon.tsx';

const STATUS_META: Record<DepositStatus, { label: string; icon: IconName; className: string }> = {
  PENDING: { label: 'BEKLİYOR', icon: 'clock', className: 'border-gold/30 bg-gold-soft text-gold' },
  VERIFIED: { label: 'DOĞRULANDI', icon: 'circle-check', className: 'border-brand/30 bg-brand text-white' },
  REJECTED: { label: 'REDDEDİLDİ', icon: 'circle-x', className: 'border-danger/30 bg-danger/10 text-danger' },
};

export function StatusBadge({ status }: { status: DepositStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${meta.className}`}>
      <Icon name={meta.icon} className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}

export function DemoBadge({ label = 'DEMO' }: { label?: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-deep/25 bg-support px-2 py-0.5 text-xs font-bold tracking-wide text-deep"
      title="Sentetik veya simülasyon verisi"
    >
      {label}
    </span>
  );
}

/** Demo kaydi veya simule agirlik metinle DEMO etiketlenir (MIMARI.md §9.5). */
export const isDemoDeposit = (d: Deposit): boolean => d.isDemo || d.weightSource === 'SIMULATED';

const SOURCE_LABELS: Record<WeightSource, string> = {
  MANUAL: 'Görevli tartımı',
  SCALE: 'ESP32 tartı',
  SIMULATED: 'Simülasyon · DEMO',
};

export function WeightSourceBadge({ source }: { source: WeightSource }) {
  return (
    <span className="inline-flex items-center rounded-md border border-ink/15 bg-canvas px-2 py-0.5 text-xs font-medium text-ink">
      {SOURCE_LABELS[source]}
    </span>
  );
}

const QUALITY_LABELS: Record<Quality, string> = {
  good: 'İyi (×1,2)',
  normal: 'Normal (×1,0)',
  low: 'Düşük (×0,5)',
};

export function qualityLabel(quality: Quality): string {
  return QUALITY_LABELS[quality];
}

const ROLE_LABELS: Record<Role, string> = {
  CITIZEN: 'Vatandaş',
  OPERATOR: 'Görevli',
  ADMIN: 'Yönetici',
};

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span className="inline-flex items-center rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold text-white">
      {ROLE_LABELS[role]}
    </span>
  );
}
