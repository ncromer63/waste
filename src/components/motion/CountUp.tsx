import { useReveal } from '../../hooks/useReveal.ts';
import { useCountUp } from '../../hooks/useCountUp.ts';

interface CountUpProps {
  /** Sunucudan gelen deger; frontend hesap yapmaz. */
  value: number;
  /** Bicimleyici, ornegin formatKg. */
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}

/** Deger goruntu alanina girince 0'dan sunucu degerine sayar. Ekran okuyucu yalniz son degeri okur. */
export function CountUp({ value, format = (n) => String(Math.round(n)), duration, className }: CountUpProps) {
  const { ref, shown } = useReveal<HTMLSpanElement>({ threshold: 0.3 });
  const current = useCountUp(value, { duration, active: shown });
  return (
    <span ref={ref} className={`tabular-nums ${className ?? ''}`}>
      <span aria-hidden="true">{format(current)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
