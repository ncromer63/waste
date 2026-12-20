import { useLayoutEffect, useRef, useState } from 'react';

const DURATION_MS = 700;

function canAnimate(): boolean {
  return (
    document.visibilityState === 'visible' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Sunucudan gelen degeri sayarak gosterir; hesap yapmaz. Ilk cizimde ve animasyon yoksa dogrudan
 * son deger yazilir. Deger degisince eski degerden yenisine gecer.
 */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  /** Ekranda o an yazan deger; yeni animasyon buradan baslar. */
  const current = useRef(0);

  useLayoutEffect(() => {
    const show = (n: number) => {
      current.current = n;
      setShown(n);
    };
    const start = current.current;
    if (start === value || !canAnimate()) {
      show(value);
      return;
    }
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - startedAt) / DURATION_MS));
      const eased = 1 - (1 - t) ** 4;
      show(t === 1 ? value : start + (value - start) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    show(start);
    // Sekme arka plana gecerse kare gelmez; yarim sayi ekranda kalmasin.
    const timer = setTimeout(() => show(value), DURATION_MS + 200);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [value]);

  return <>{format(shown)}</>;
}
