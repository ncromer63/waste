import type { LoyaltyLevel } from '../../services/types.ts';

const LEAF = 'M0 0C2-12 14-18 26-16 25-4 14 4 0 0Z';

function Leaf({ x, y, rotate = 0, flip = false, scale = 1, light = false }: {
  x: number;
  y: number;
  rotate?: number;
  flip?: boolean;
  scale?: number;
  light?: boolean;
}) {
  return (
    <path
      d={LEAF}
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) rotate(${rotate})`}
      fill={light ? 'var(--color-accent)' : 'var(--color-leaf)'}
    />
  );
}

export function Tree({ x, base, scale = 1 }: { x: number; base: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${base}) scale(${scale})`}>
      <path d="M0 0v-34" stroke="var(--color-gold-bright)" strokeWidth="6" strokeLinecap="round" />
      <path d="M0-14 10-24" stroke="var(--color-gold-bright)" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="-13" cy="-44" r="17" fill="var(--color-leaf)" />
      <circle cx="14" cy="-46" r="18" fill="var(--color-leaf)" />
      <circle cx="0" cy="-60" r="20" fill="var(--color-accent)" />
    </g>
  );
}

/** Sadakat seviyesinin cizimi: fidandan ormana. Sus amaclidir, seviye adi yaninda yazilir. */
export function PlantArt({ level, className = '' }: { level: LoyaltyLevel; className?: string }) {
  return (
    <svg viewBox="0 0 140 130" fill="none" aria-hidden="true" className={className}>
      <ellipse cx="70" cy="114" rx="56" ry="10" fill="var(--color-soil)" />
      <g className="plant-sway">
        {level === 'FIDAN' ? (
          <>
            <path d="M70 112V74" stroke="var(--color-leaf)" strokeWidth="5" strokeLinecap="round" />
            <Leaf x={70} y={80} scale={1.25} light />
            <Leaf x={70} y={90} scale={1.05} flip />
          </>
        ) : level === 'FILIZ' ? (
          <>
            <path d="M70 112V46" stroke="var(--color-leaf)" strokeWidth="5" strokeLinecap="round" />
            <Leaf x={70} y={52} scale={1.2} light />
            <Leaf x={70} y={64} scale={1.25} flip />
            <Leaf x={70} y={82} scale={1.35} />
            <Leaf x={70} y={94} scale={1.1} flip light />
          </>
        ) : level === 'AGAC' ? (
          <Tree x={70} base={112} scale={1.25} />
        ) : (
          <>
            <Tree x={34} base={110} scale={0.82} />
            <Tree x={106} base={110} scale={0.86} />
            <Tree x={70} base={114} scale={1.15} />
          </>
        )}
      </g>
    </svg>
  );
}
