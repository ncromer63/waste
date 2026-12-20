import type { CSSProperties } from 'react';

const LEAVES = [
  { x: -150, y: -70, r: -160 },
  { x: -95, y: -115, r: 120 },
  { x: -40, y: -85, r: -90 },
  { x: 25, y: -125, r: 150 },
  { x: 80, y: -80, r: -140 },
  { x: 140, y: -110, r: 100 },
  { x: 175, y: -50, r: -70 },
  { x: -190, y: -30, r: 80 },
];

/** Basari anlarinda bir kez calisan yaprak patlamasi. Azaltilmis harekette gorunmez. */
export function LeafBurst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {LEAVES.map((leaf, i) => (
        <svg
          key={leaf.x}
          viewBox="0 0 24 24"
          className={`leaf-burst absolute left-1/2 top-2/3 h-5 w-5 ${
            i % 3 === 0 ? 'text-gold-bright' : i % 3 === 1 ? 'text-accent' : 'text-leaf'
          }`}
          style={
            { '--x': `${leaf.x}px`, '--y': `${leaf.y}px`, '--r': `${leaf.r}deg`, animationDelay: `${i * 25}ms` } as CSSProperties
          }
        >
          <path fill="currentColor" d="M4 20C3 9 10 3 21 3c0 11-6 18-17 17Z" />
        </svg>
      ))}
    </span>
  );
}
