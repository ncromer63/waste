import { useReveal } from '../../hooks/useReveal.ts';

interface ProgressBarProps {
  /** 0-100 arasi yuzde; sunucudan gelen oran. */
  percent: number;
  label: string;
  className?: string;
}

/** Gorunur olunca soldan dolarak gelen ilerleme cubugu. */
export function ProgressBar({ percent, label, className = '' }: ProgressBarProps) {
  const { ref, shown } = useReveal<HTMLDivElement>();
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(p)}
      className={`h-2 w-full overflow-hidden rounded-full bg-ink/10 ${className}`}
    >
      <div
        className="h-full rounded-full bg-brand transition-[width] duration-[900ms] ease-[var(--ease-out-soft)]"
        style={{ width: shown ? `${p}%` : '0%' }}
      />
    </div>
  );
}
