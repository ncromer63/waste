import type { CSSProperties } from 'react';

const LEAVES = [
  { dx: '-64px', dy: '-58px', rot: '-70deg', c: 'bg-accent' },
  { dx: '58px', dy: '-66px', rot: '80deg', c: 'bg-brand' },
  { dx: '-76px', dy: '10px', rot: '-120deg', c: 'bg-brand' },
  { dx: '74px', dy: '16px', rot: '110deg', c: 'bg-accent' },
  { dx: '-30px', dy: '-84px', rot: '40deg', c: 'bg-accent' },
  { dx: '34px', dy: '-80px', rot: '-50deg', c: 'bg-brand' },
];

/**
 * Basari mikro-animasyonu (< 1 sn): onay isareti cizilir, CSS yaprak konfetisi sacilir.
 * Salt susleme: anlam `label` ile metinle verilir. Hareket azaltilinca isaret anlik gorunur, yapraklar gizlenir.
 */
export function SuccessBurst({ label, size = 72 }: { label?: string; size?: number }) {
  return (
    <span
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {LEAVES.map((l, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`absolute left-1/2 top-1/2 h-2.5 w-1.5 rounded-[60%_0_60%_0] opacity-0 motion-reduce:hidden ${l.c}`}
          style={
            {
              '--dx': l.dx,
              '--dy': l.dy,
              '--rot': l.rot,
              animation: `leaf-burst 850ms var(--ease-out-soft) ${120 + i * 30}ms both`,
            } as CSSProperties
          }
        />
      ))}
      <svg viewBox="0 0 72 72" width={size} height={size} aria-hidden="true" className="animate-pop">
        <circle cx="36" cy="36" r="32" className="fill-support stroke-brand" strokeWidth="3" />
        <path
          d="M22 37 l10 10 l19 -22"
          fill="none"
          className="stroke-brand"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="48"
          style={{ '--len': 48, animation: 'draw 520ms var(--ease-out-soft) 160ms both' } as CSSProperties}
        />
      </svg>
    </span>
  );
}
