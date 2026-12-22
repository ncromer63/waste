import type {
  Deposit,
  DepositStatus,
  LedgerEventType,
  OrganizationType,
  PriorityLevel,
  PriorityLevelReason,
  Quality,
  RewardType,
  Role,
  WeightSource,
} from '../../services/types.ts';

import { Icon, type IconName } from './Icon.tsx';

const STATUS_META: Record<DepositStatus, { label: string; icon: IconName; className: string }> = {
  PENDING: { label: 'Tartım bekliyor', icon: 'clock', className: 'text-gold' },
  VERIFIED: { label: 'Doğrulandı', icon: 'circle-check', className: 'text-brand' },
  REJECTED: { label: 'Reddedildi', icon: 'circle-x', className: 'text-danger' },
};

export function StatusBadge({ status }: { status: DepositStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.className}`}>
      <Icon name={meta.icon} className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}

export function DemoBadge({ label = 'DEMO' }: { label?: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-deep/25 bg-white px-1.5 text-xs font-semibold text-deep"
      title="Sentetik veya simülasyon verisi"
    >
      {label}
    </span>
  );
}

/** Demo kaydi veya simule agirlik metinle DEMO etiketlenir. */
export const isDemoDeposit = (d: Deposit): boolean => d.isDemo || d.weightSource === 'SIMULATED';

const SOURCE_LABELS: Record<WeightSource, string> = {
  MANUAL: 'Görevli tartımı',
  SCALE: 'Tartıdan okundu',
  SIMULATED: 'Simülasyon · DEMO',
};

export function WeightSourceBadge({ source }: { source: WeightSource }) {
  return (
    <span className="text-ink/75">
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

export const ROLE_LABELS: Record<Role, string> = {
  CITIZEN: 'Vatandaş',
  OPERATOR: 'Görevli',
  ADMIN: 'Yönetici',
};

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span className="inline-flex items-center rounded-full border border-brand/20 bg-support px-2.5 py-0.5 text-xs font-semibold text-deep">
      {ROLE_LABELS[role]}
    </span>
  );
}

export const EVENT_TYPE_LABELS: Record<LedgerEventType, string> = {
  EARN: 'Kazanım',
  REDEEM: 'Harcama',
  EXPIRE: 'Süre Dolumu',
  ADJUST: 'Düzeltme',
};

export const ORG_TYPE_LABELS: Record<OrganizationType, string> = {
  KAMPUS: 'Kampüs',
  BELEDIYE: 'Belediye',
  ISLETME: 'İşletme',
  OKUL: 'Okul',
  APARTMAN: 'Apartman',
};

export const REWARD_TYPE_LABELS: Record<RewardType, string> = {
  DISCOUNT_CODE: 'İndirim Kodu',
  GIFT_CARD: 'Hediye Çeki',
  UTILITY_BILL: 'Fatura Desteği',
};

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
