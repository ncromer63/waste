import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon.tsx';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  badge?: ReactNode;
  emphasis?: boolean;
  icon?: IconName;
}

/** Ozet karti. emphasis: ana metrik (onlenen CO2e) icin buyuk gosterim. */
export function StatCard({ label, value, hint, badge, emphasis = false, icon }: StatCardProps) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${
        emphasis
          ? 'border-brand/25 bg-gradient-to-br from-support via-white to-white sm:col-span-2'
          : 'border-support bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2.5 text-sm font-medium text-ink/80">
          {icon ? (
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                emphasis ? 'bg-brand text-white' : 'bg-support text-brand'
              }`}
            >
              <Icon name={icon} className="h-5 w-5" />
            </span>
          ) : null}
          {label}
        </span>
        {badge}
      </div>
      <div className={`mt-3 font-extrabold tabular-nums tracking-tight text-brand ${emphasis ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'}`}>
        {value}
      </div>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-ink/80">{hint}</p> : null}
    </div>
  );
}
