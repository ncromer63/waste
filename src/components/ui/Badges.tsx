import type {
  Deposit,
  DepositStatus,
  PriorityLevel,
  PriorityLevelReason,
  Quality,
  Role,
  WeightSource,
} from '../../services/types.ts';

const STATUS_META: Record<DepositStatus, { label: string; className: string }> = {
  PENDING: { label: 'BEKLİYOR', className: 'border-accent/60 bg-support text-deep' },
  VERIFIED: { label: 'DOĞRULANDI', className: 'border-brand/30 bg-brand text-white' },
  REJECTED: { label: 'REDDEDİLDİ', className: 'border-danger/30 bg-danger/10 text-danger' },
};

export function StatusBadge({ status }: { status: DepositStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export function DemoBadge({ label = 'DEMO' }: { label?: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full border border-deep/25 bg-support px-2 py-0.5 text-xs font-bold tracking-wide text-deep"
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

const PRIORITY_META: Record<PriorityLevel, { label: string; className: string }> = {
  HIGH: { label: 'Yüksek', className: 'border-red-300 bg-red-100 text-red-900' },
  MEDIUM: { label: 'Orta', className: 'border-amber-300 bg-amber-100 text-amber-900' },
  LOW: { label: 'Düşük', className: 'border-emerald-300 bg-emerald-100 text-emerald-900' },
  UNKNOWN: { label: 'Hesaplanamadı', className: 'border-slate-300 bg-slate-100 text-slate-700' },
};

export function PriorityBadge({ level }: { level: PriorityLevel }) {
  const meta = PRIORITY_META[level];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export function priorityReasonLabel(reason: PriorityLevelReason | null): string | null {
  if (reason === 'FULL') return 'kap dolu';
  if (reason === 'WAIT_CAP') return 'bekleme sınırı aşıldı';
  return null;
}
