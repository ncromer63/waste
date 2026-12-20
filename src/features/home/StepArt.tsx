/** Uc adimin cizimi. Hareket kaydirmaya baglidir (CSS view timeline), JavaScript calismaz. */
export function BinArt() {
  return (
    <svg viewBox="0 0 160 120" fill="none" aria-hidden="true" className="h-28 w-auto">
      <path d="M46 48h68l-7 62H53Z" fill="var(--color-brand)" />
      <path d="M62 62h6l2 36h-5ZM77 62h6v36h-6ZM92 62h6l-3 36h-5Z" fill="var(--color-leaf)" />
      <path className="step-lid" d="M40 36h80a5 5 0 0 1 0 10H40a5 5 0 0 1 0-10Zm30-8h20v8H70Z" fill="var(--color-deep)" />
      <path className="step-drop" d="M70 20c2-14 14-18 26-15-1 12-12 20-26 15Z" fill="var(--color-accent)" />
    </svg>
  );
}

export function ScaleArt() {
  return (
    <svg viewBox="0 0 160 120" fill="none" aria-hidden="true" className="h-28 w-auto">
      <path d="M36 30h88l-8 12H44Z" fill="var(--color-deep)" />
      <path d="M74 42h12v12H74Z" fill="var(--color-deep)" />
      <path d="M42 110c0-32 14-58 38-58s38 26 38 58Z" fill="var(--color-lagoon)" />
      <circle cx="80" cy="84" r="22" fill="var(--color-white)" />
      <path d="M80 68v5M96 84h-5M64 84h5" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" />
      <path className="step-needle" d="M80 84V70" stroke="var(--color-danger)" strokeWidth="4" strokeLinecap="round" />
      <path d="M58 30C56 16 68 8 82 10c14 1 22 10 20 20Z" fill="var(--color-leaf)" />
    </svg>
  );
}

export function PointsArt() {
  return (
    <svg viewBox="0 0 160 120" fill="none" aria-hidden="true" className="h-28 w-auto">
      {[0, 1, 2].map((i) => (
        <g key={i} className="step-coin" style={{ animationDelay: `${i * 60}ms` }}>
          <ellipse cx="80" cy={102 - i * 18} rx="40" ry="13" fill="var(--color-gold)" />
          <ellipse cx="80" cy={96 - i * 18} rx="40" ry="13" fill="var(--color-gold-bright)" />
        </g>
      ))}
      <path className="step-coin" d="M80 60c0-16 12-28 30-28 0 18-12 30-30 28Zm0 0c-2-10-10-18-22-18 0 12 10 20 22 18Z" fill="var(--color-leaf)" />
    </svg>
  );
}

/** Yazicidan cikan makbuz. Ornektir; gercek kayit degildir. */
export function ReceiptArt() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-72">
      <div className="relative z-10 h-4 rounded-full bg-soil" />
      <div className="-mt-2 overflow-hidden px-4 pb-2">
        <div className="receipt-paper bg-white px-6 pb-10 pt-8 font-mono text-sm text-deep">
          <p className="text-center font-display text-xl font-bold">WASTE</p>
          <p className="mt-1 text-center text-xs">ÖRNEK MAKBUZ</p>
          <dl className="mt-5 space-y-1.5 border-y border-dashed border-ink/35 py-4">
            <div className="flex justify-between"><dt>Sebze, meyve</dt><dd>2,4 kg</dd></div>
            <div className="flex justify-between"><dt>Kalite</dt><dd>normal</dd></div>
            <div className="flex justify-between"><dt>Tartan</dt><dd>görevli</dd></div>
          </dl>
          <p className="mt-4 break-all text-xs leading-relaxed">özet 9f2c41d07be8…a71e</p>
          <p className="mt-3 text-center text-xs">adınız bu kayıtta yok</p>
        </div>
      </div>
    </div>
  );
}
