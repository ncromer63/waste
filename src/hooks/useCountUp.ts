import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion.ts';

const easeOutExpo = (t: number): number => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Sunucudan gelen `target` degerine sayarak ulasir. Frontend hesap yapmaz: yalniz gosterim animasyonu.
 * Hareket azaltiliyorsa, `active` false ise ya da tarayici disinda anlik `target` doner.
 * Hedef degisirse mevcut gosterilen degerden yeni hedefe animasyon yapar.
 */
export function useCountUp(target: number, options?: { duration?: number; active?: boolean }): number {
  const duration = options?.duration ?? 1100;
  const active = options?.active ?? true;
  const reduced = usePrefersReducedMotion();
  const instant = reduced || typeof window === 'undefined' || typeof requestAnimationFrame !== 'function';
  const [value, setValue] = useState<number>(() => (instant ? target : 0));
  const current = useRef(value);
  current.current = value;

  useEffect(() => {
    if (instant) {
      setValue(target);
      return;
    }
    if (!active) return;
    const from = current.current;
    if (from === target) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(from + (target - from) * easeOutExpo(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, active, instant]);

  return instant ? target : value;
}
