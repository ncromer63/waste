import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion.ts';

const canObserve = (): boolean => typeof window !== 'undefined' && 'IntersectionObserver' in window;

/**
 * Oge goruntu alanina girince bir kez `shown` olur (kaydirinca belirme).
 * IntersectionObserver yoksa, hareket azaltiliyorsa ya da sunucu ortaminda baslangicta gorunur.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(options?: { rootMargin?: string; threshold?: number }) {
  const ref = useRef<T | null>(null);
  const reduced = usePrefersReducedMotion();
  const [seen, setSeen] = useState(false);
  const shown = seen || reduced || !canObserve();
  const rootMargin = options?.rootMargin ?? '0px 0px -8% 0px';
  const threshold = options?.threshold ?? 0.12;

  useEffect(() => {
    const el = ref.current;
    if (shown || !el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown, rootMargin, threshold]);

  return { ref, shown };
}
