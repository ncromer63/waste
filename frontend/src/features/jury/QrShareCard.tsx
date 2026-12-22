import { useSyncExternalStore } from 'react';
import { qrMatrix } from './qr.ts';

const MARGIN = 4;
const LOOPBACK = /^(localhost|127\.|\[::1\])/;

/** Telefonun acabilecegi adres; yalniz bu bilgisayarda calisan adres icin null. */
export function shareableOrigin(origin: string, hostname: string): string | null {
  return LOOPBACK.test(hostname) || new TextEncoder().encode(origin).length > 106 ? null : origin;
}

export function QrCode({ value }: { value: string }) {
  const grid = qrMatrix(value);
  const size = grid.length + MARGIN * 2;
  const path = grid
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + MARGIN} ${y + MARGIN}h1v1h-1z` : '')))
    .join('');
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${value} adresini açan QR kod`}
      shapeRendering="crispEdges"
      className="h-auto w-full rounded-2xl bg-white text-deep"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}

const subscribe = () => () => {};

/** Genis ekranda (sunum, bilgisayar) gorunur: salondakiler kodu okutup kendi telefonunda dener. */
export function QrShareCard() {
  const origin = useSyncExternalStore(
    subscribe,
    () => shareableOrigin(window.location.origin, window.location.hostname),
    () => null,
  );
  if (!origin) return null;
  return (
    <section
      aria-labelledby="qr-heading"
      className="hidden items-center justify-between gap-10 rounded-[var(--radius-card)] border border-brand/25 bg-support p-10 lg:flex"
    >
      <div className="max-w-xl">
        <h2 id="qr-heading" className="text-3xl font-semibold tracking-tight text-deep">
          Kendi telefonunuzda deneyin
        </h2>
        <p className="mt-3 text-base text-ink/80">
          Telefonunuzun kamerasını koda tutun. WASTE açılır; isterseniz ana ekranınıza ekleyip uygulama gibi
          kullanabilirsiniz.
        </p>
        <p className="mt-4 break-all font-mono text-sm text-deep">{origin}</p>
      </div>
      <div className="w-64 shrink-0">
        <QrCode value={origin} />
      </div>
    </section>
  );
}
