import type {
  Deposit,
  DepositStatus,
  OrganizationType,
  Quality,
  RewardType,
  Role,
  WeightSource,
} from '../../services/types.ts';

const STATUS_META: Record<DepositStatus, { label: string; className: string }> = {
  PENDING: { label: 'BEKLİYOR', className: 'border-accent/50 bg-support text-deep' },
  VERIFIED: { label: 'DOĞRULANDI', className: 'border-brand/25 bg-brand text-white' },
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
      className="inline-flex items-center rounded-full border border-deep/20 bg-support px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-deep"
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
  SCALE: 'ESP32 tartı',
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

const ROLE_LABELS: Record<Role, string> = {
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
