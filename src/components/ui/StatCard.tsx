import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  badge?: ReactNode;
  emphasis?: boolean;
}

/** Ozet karti. emphasis: ana metrik (onlenen CO2e) icin buyuk gosterim. */
export function StatCard({ label, value, hint, badge, emphasis = false }: StatCardProps) {
  return (
    <div
      className={`rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-card)] transition ${
        emphasis
          ? 'border-brand/20 bg-support/60 sm:col-span-2'
          : 'border-ink/10 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-ink/75">{label}</span>
        {badge}
      </div>
      <div
        className={`mt-3 font-semibold tracking-tight text-brand ${
          emphasis ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
        }`}
      >
        {value}
      </div>
      {hint ? <p className="mt-3 text-xs leading-relaxed text-ink/75">{hint}</p> : null}
    </div>
  );
}
