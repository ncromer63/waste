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
export function CountUp({
  value,
  format,
  inView = false,
}: {
  value: number;
  format: (n: number) => string;
  /** Ekranin altindaki sayi, kullanici oraya gelince sayar. */
  inView?: boolean;
}) {
  const [shown, setShown] = useState(value);
  /** Ekranda o an yazan deger; yeni animasyon buradan baslar. */
  const current = useRef(0);
  const box = useRef<HTMLSpanElement>(null);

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
    let startedAt = 0;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - startedAt) / DURATION_MS));
      const eased = 1 - (1 - t) ** 4;
      show(t === 1 ? value : start + (value - start) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    function run() {
      startedAt = performance.now();
      show(start);
      frame = requestAnimationFrame(tick);
      // Sekme arka plana gecerse kare gelmez; yarim sayi ekranda kalmasin.
      timer = setTimeout(() => show(value), DURATION_MS + 200);
    }
    let observer: IntersectionObserver | undefined;
    const el = box.current;
    // Gorunene dek son deger yazar.
    if (!el || el.getBoundingClientRect().top < window.innerHeight) run();
    else {
      observer = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer?.disconnect();
        run();
      });
      observer.observe(el);
    }
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [value]);

  return inView ? <span ref={box}>{format(shown)}</span> : <>{format(shown)}</>;
}
