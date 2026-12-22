import type { ReactNode } from 'react';

export interface ImpactRow {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  badge?: ReactNode;
  /** Renk anlam tasir: gold puan/bekleyen, lagoon tartim, sprout enerji. */
  tone?: 'ink' | 'gold' | 'lagoon' | 'sprout';
}

interface ImpactPanelProps {
  ariaLabel: string;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  rows: ImpactRow[];
  note?: ReactNode;
}

const TONES = { ink: 'text-deep', gold: 'text-gold', lagoon: 'text-lagoon', sprout: 'text-sprout' };

/** Etki ozeti: tek buyuk iklim sayisi ve yaninda cizgiyle ayrilan diger degerler. */
export function ImpactPanel({ ariaLabel, label, value, hint, rows, note }: ImpactPanelProps) {
  return (
    <section
      aria-label={ariaLabel}
      className="overflow-hidden rounded-[var(--radius-card)] border border-ink/10 bg-white shadow-[var(--shadow-card)]"
    >
      <div className="grid lg:grid-cols-12">
        <div className="relative isolate flex flex-col bg-support p-6 pb-16 sm:p-8 sm:pb-20 lg:col-span-5">
          <p className="text-sm font-medium text-ink">{label}</p>
          <p className="mt-2 font-display text-4xl font-bold leading-none tracking-tight text-brand tabular-nums sm:text-6xl">
            {value}
          </p>
          {hint ? <p className="mt-4 max-w-sm text-xs leading-relaxed text-ink/80">{hint}</p> : null}
          {/* Markanin tepe egrisi */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 60"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 -z-10 h-12 w-full sm:h-16"
          >
            <path d="M0 34C90 2 170 8 250 30s110 20 150 4v26H0Z" className="fill-hill-near" />
            <path d="M0 50c80-20 160-12 230-2s120 6 170-8v20H0Z" className="fill-accent" />
          </svg>
        </div>
        <dl className="divide-y divide-ink/10 px-6 sm:px-8 lg:col-span-7">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4 py-4">
              <dt className="min-w-0 text-sm font-medium text-deep sm:text-base">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {row.label}
                  {row.badge}
                </span>
                {row.hint ? <span className="mt-0.5 block text-xs font-normal leading-relaxed text-ink/75">{row.hint}</span> : null}
              </dt>
              <dd
                className={`shrink-0 font-display text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${TONES[row.tone ?? 'ink']}`}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {note ? <p className="border-t border-ink/10 px-6 py-4 text-xs leading-relaxed text-ink/80 sm:px-8">{note}</p> : null}
    </section>
  );
}
