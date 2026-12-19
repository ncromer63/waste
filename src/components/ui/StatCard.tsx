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
      className={`rounded-2xl border p-5 shadow-sm transition ${
        emphasis
          ? 'border-brand/25 bg-gradient-to-br from-support via-white to-white sm:col-span-2'
          : 'border-support bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-ink/75">{label}</span>
        {badge}
      </div>
      <div className={`mt-2 font-extrabold tracking-tight text-brand ${emphasis ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'}`}>
        {value}
      </div>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-ink/70">{hint}</p> : null}
    </div>
  );
}
