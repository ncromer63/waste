import { useReveal } from '../../hooks/useReveal.ts';
import type { LoyaltyLevel } from '../../services/types.ts';

const LEVEL_LABEL: Record<LoyaltyLevel, string> = {
  FIDAN: 'Fidan',
  FILIZ: 'Filiz',
  AGAC: 'Ağaç',
  ORMAN: 'Orman',
};

interface LevelRingProps {
  level: LoyaltyLevel;
  /** 0-100: sonraki seviyeye ilerleme (sunucudan). Son seviyede 100. */
  percent: number;
  size?: number;
  caption?: string;
}

/** Seviye halkasi: ilerleme yayi gorununce dolar; ortada seviye adi. */
export function LevelRing({ level, percent, size = 128, caption }: LevelRingProps) {
  const { ref, shown } = useReveal<HTMLDivElement>();
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  const offset = shown ? c * (1 - p / 100) : c;
  return (
    <div
      ref={ref}
      role="img"
      aria-label={`Seviye ${LEVEL_LABEL[level]}, sonraki seviyeye yüzde ${Math.round(p)}`}
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-ink/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="stroke-brand transition-[stroke-dashoffset] duration-[1100ms] ease-[var(--ease-out-soft)]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-semibold tracking-tight text-deep">{LEVEL_LABEL[level]}</span>
        {caption ? <span className="text-[11px] text-ink/70">{caption}</span> : null}
      </div>
    </div>
  );
}
