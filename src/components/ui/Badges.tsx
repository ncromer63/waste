import type {
  Deposit,
  DepositStatus,
  LedgerEventType,
  OrganizationType,
  Quality,
  RewardType,
  Role,
  WeightSource,
} from '../../services/types.ts';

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
      className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-deep/20 bg-support px-2.5 py-0.5 text-xs font-semibold tracking-wide text-deep"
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
    <span className="inline-flex items-center rounded-full border border-ink/15 bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink">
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
