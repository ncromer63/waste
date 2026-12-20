import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Tree } from '../../components/ui/PlantArt.tsx';

const FALL_MS = 620;

const SCRAPS: { name: string; art: ReactNode }[] = [
  {
    name: 'Portakal kabuğu',
    art: (
      <>
        <path d="M8 34C8 17 20 7 34 7c12 0 20 7 22 16-9-5-19-4-26 2-7 5-9 14-5 24C14 49 8 43 8 34Z" fill="var(--color-peel)" />
        <path d="M25 49c-4-10-2-19 5-24 7-6 17-7 26-2-8 0-15 3-19 8-4 6-5 12-3 19-3 1-6 0-9-1Z" fill="var(--color-peel-soft)" />
      </>
    ),
  },
  {
    name: 'Yumurta kabuğu',
    art: (
      <>
        <path d="M10 33c0 13 10 22 22 22s22-9 22-22l-7 5-7-8-8 8-8-8-7 8-7-5Z" fill="var(--color-shell)" />
        <path d="M16 45c4 6 9 10 16 10s13-4 17-10c-5 3-11 4-17 4s-12-1-16-4Z" fill="var(--color-shell-shade)" />
      </>
    ),
  },
  {
    name: 'Elma koçanı',
    art: (
      <>
        <path d="M17 13c8 3 22 3 30 0-2 7-8 11-8 19s6 12 8 19c-8 4-22 4-30 0 2-7 8-11 8-19s-6-12-8-19Z" fill="var(--color-shell)" />
        <path d="M17 13c8 3 22 3 30 0l-3 7c-7 2-17 2-24 0l-3-7ZM17 51c8 4 22 4 30 0l-3-7c-7-2-17-2-24 0l-3 7Z" fill="var(--color-apple)" />
        <path d="M32 14c0-4 1-7 4-10" stroke="var(--color-bark)" strokeWidth="3" strokeLinecap="round" />
        <path d="M30 29c2 1 2 5 0 7-2-2-2-6 0-7ZM35 31c2 1 2 5 0 7-2-2-2-6 0-7Z" fill="var(--color-bark)" />
      </>
    ),
  },
  {
    name: 'Muz kabuğu',
    art: (
      <>
        <path d="M30 8h6l2 12c8 8 14 18 18 31-9-2-17-10-21-20-1 10-4 18-9 24-3-7-3-16 0-25-5 8-11 14-19 16 2-12 9-21 21-26l2-12Z" fill="var(--color-gold-bright)" />
        <path d="M30 8h6l1 5h-8l1-5Z" fill="var(--color-bark)" />
        <path d="M35 31c-1-5-1-8 0-11 8 8 15 19 21 31-9-2-17-10-21-20Z" fill="var(--color-banana-shade)" />
      </>
    ),
  },
];

const MESSAGES = [
  'Bir kabuğa dokunun, toprağa bırakın.',
  'Filiz kök saldı. Devam edin.',
  'Yapraklanıyor.',
  'Bir kabuk kaldı.',
  'Evin ışığı yandı.',
];

/**
 * Ana sayfanin sahnesi: kabuk topraga duser, filiz buyur, dorduncude evin isigi yanar.
 * Kaydirinca kamera topraga dalar ve sayfa yerin altindaki sayilarla surer (styles.css, scene-dive).
 * Sus amaclidir; gercek teslim, puan veya enerji hesabi degildir.
 */
export function GrowScene() {
  const [dropped, setDropped] = useState<number[]>([]);
  const [stage, setStage] = useState(0);
  const count = dropped.length;

  // Filiz, kabuk topraga degince buyur.
  useEffect(() => {
    const timer = setTimeout(() => setStage(count), count === 0 ? 0 : FALL_MS - 120);
    return () => clearTimeout(timer);
  }, [count]);

  const done = stage === SCRAPS.length;

  return (
    <div className="scene-dive bleed">
    <div className="grow-scene relative" data-stage={stage}>
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        fill="none"
        className="scene-back absolute inset-0 h-full w-full"
      >
        {/* Marka kilavuzundaki tepe kivrimlari */}
        <path d="M0 214C170 130 330 150 520 190s360 10 680-76v300H0Z" fill="var(--color-hill-far)" />
        <path d="M0 236c220-60 420-34 620-22s400-10 580-66v270H0Z" fill="var(--color-hill-near)" />
        <Tree x={150} base={236} scale={1.25} />
        <Tree x={218} base={232} scale={0.85} />
        <Tree x={1040} base={214} scale={1.35} />
        <Tree x={975} base={222} scale={0.9} />

      </svg>
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        fill="none"
        className="scene-front absolute inset-0 h-full w-full"
      >
        {/* Ev */}
        <g>
          <path d="M706 178h84v62h-84z" fill="var(--color-white)" />
          <path d="m694 182 54-42 54 42Z" fill="var(--color-brand)" />
          <path d="M772 146v-14h12v24" fill="var(--color-deep)" />
          <path className="scene-window" d="M718 192h22v20h-22zM756 192h22v20h-22z" />
          <path d="M740 240v-20h16v20" fill="var(--color-deep)" />
          <g className="scene-glow">
            <path d="m748 92 0 16M708 106l10 12M788 106l-10 12" stroke="var(--color-gold-bright)" strokeWidth="5" strokeLinecap="round" />
          </g>
        </g>

        {/* Toprak kesiti */}
        <path d="M0 250c200-26 400-16 600-12s400 6 600-18v200H0Z" fill="var(--color-accent)" />
        <path d="M0 262c200-26 400-16 600-12s400 6 600-18v200H0Z" fill="var(--color-forest)" />
        <path d="M0 330c180-22 380 14 600 4s420-30 600-6v100H0Z" fill="var(--color-soil)" />
        <path d="M-600 419h2400v600H-600z" fill="var(--color-soil)" />
        <g fill="var(--color-leaf)" opacity="0.5">
          <circle cx="90" cy="300" r="7" /><circle cx="232" cy="318" r="4" /><circle cx="352" cy="292" r="5" />
          <circle cx="452" cy="368" r="6" /><circle cx="880" cy="290" r="6" /><circle cx="985" cy="312" r="4" />
          <circle cx="1110" cy="286" r="7" /><circle cx="806" cy="376" r="5" />
        </g>

        {/* Solucan: topragin asil iscisi */}
        <path
          d="M420 310c10-12 20-12 30 0s20 12 30 0"
          stroke="var(--color-peel-soft)"
          strokeWidth="9"
          strokeLinecap="round"
          className="scene-worm"
        />

        {/* Kok ve enerji hatti */}
        <path
          pathLength={1}
          className="scene-root"
          d="M600 244c-4 30-30 34-34 64M600 250c6 24 28 22 34 46"
          stroke="var(--color-hill-near)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M600 246c0 60 6 96 50 96 56 0 96-28 98-100"
          stroke="var(--color-brand)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          pathLength={1}
          className="scene-line"
          d="M600 246c0 60 6 96 50 96 56 0 96-28 98-100"
          stroke="var(--color-gold-bright)"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Filiz */}
        <g transform="translate(600 244) scale(0.8)">
          <ellipse rx="34" ry="8" fill="var(--color-soil)" />
          <g className="scene-plant">
            <path d="M0 0C2-34-3-70 0-104" stroke="var(--color-leaf)" strokeWidth="7" strokeLinecap="round" />
            <path className="scene-leaf" data-at="1" d="M0-24C4-46 26-56 48-52 46-30 26-16 0-24Z" fill="var(--color-accent)" />
            <path className="scene-leaf" data-at="2" d="M0-46C-4-68-26-78-48-74-46-52-26-38 0-46Z" fill="var(--color-leaf)" />
            <path className="scene-leaf" data-at="3" d="M0-70C4-92 24-102 44-98 42-78 24-64 0-70Z" fill="var(--color-accent)" />
            <path className="scene-leaf" data-at="4" d="M0-100c-16-12-16-32-2-48 16 14 18 34 2 48Z" fill="var(--color-leaf)" />
          </g>
        </g>
      </svg>

      <div className="scene-controls absolute inset-x-0 top-0 flex flex-col items-center gap-1 px-4">
        <div className="flex h-18 items-center justify-center gap-1.5 sm:h-20 sm:gap-4">
          {done ? (
            <button
              type="button"
              autoFocus
              onClick={() => setDropped([])}
              className="pop-in min-h-11 rounded-action border border-deep/20 bg-white px-5 py-2 text-sm font-semibold text-deep transition hover:bg-support"
            >
              Baştan büyüt
            </button>
          ) : (
            SCRAPS.map((scrap, i) => {
              const isDropped = dropped.includes(i);
              return (
                <button
                  key={scrap.name}
                  type="button"
                  aria-disabled={isDropped}
                  tabIndex={isDropped ? -1 : undefined}
                  onClick={() => setDropped((prev) => (prev.includes(i) ? prev : [...prev, i]))}
                  aria-label={`${scrap.name}: toprağa bırak`}
                  className="scrap h-16 w-16 rounded-full p-1 sm:h-20 sm:w-20"
                  data-dropped={isDropped || undefined}
                  style={{ '--dx': `${(1.5 - i) * 110}%`, '--i': i } as CSSProperties}
                >
                  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-full w-full">
                    {scrap.art}
                  </svg>
                </button>
              );
            })
          )}
        </div>
        <p role="status" className="relative z-10 font-display text-base font-semibold text-deep sm:text-lg">
          {MESSAGES[stage]}
        </p>
      </div>
      <p className="absolute bottom-3 right-4 text-xs text-white/75">Temsilî çizim</p>
    </div>
    </div>
  );
}
