import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon.tsx';

/** Renk anlam tasir: brand iklim, gold puan/bekleyen, lagoon tartim/sistem, sprout enerji. */
export type Tone = 'brand' | 'gold' | 'lagoon' | 'sprout';

const TONES: Record<Tone, { chip: string; value: string; border: string }> = {
  brand: { chip: 'bg-support text-brand', value: 'text-brand', border: 'border-support' },
  gold: { chip: 'bg-gold-soft text-gold', value: 'text-gold', border: 'border-gold/15' },
  lagoon: { chip: 'bg-lagoon-soft text-lagoon', value: 'text-lagoon', border: 'border-lagoon/15' },
  sprout: { chip: 'bg-sprout-soft text-sprout', value: 'text-sprout', border: 'border-sprout/15' },
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  badge?: ReactNode;
  emphasis?: boolean;
  icon?: IconName;
  tone?: Tone;
}

/** Ozet karti. emphasis: ana metrik (onlenen CO2e) icin buyuk gosterim. */
export function StatCard({ label, value, hint, badge, emphasis = false, icon, tone = 'brand' }: StatCardProps) {
  const colors = TONES[tone];
  return (
    <div
      className={`rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-card)] transition ${
        emphasis
          ? 'border-brand/25 bg-gradient-to-br from-sprout-soft via-white to-support sm:col-span-2'
          : `${colors.border} bg-white`
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2.5 text-sm font-medium text-ink/75">
          {icon ? (
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                emphasis ? 'bg-brand text-white' : colors.chip
              }`}
            >
              <Icon name={icon} className="h-5 w-5" />
            </span>
          ) : null}
          {label}
        </span>
        {badge}
      </div>
      <div className={`mt-3 font-semibold tabular-nums tracking-tight ${colors.value} ${emphasis ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'}`}>
        {value}
      </div>
      {hint ? <p className="mt-3 text-xs leading-relaxed text-ink/75">{hint}</p> : null}
    </div>
  );
}
