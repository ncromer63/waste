/** Iskelet blok: yukleme sirasinda yer tutar (CLS onler). Boyutu className ile ver. */
export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton rounded-lg ${className}`} />;
}

/** Kart bicimli iskelet; role=status ile ekran okuyucuya duyurulur. */
export function SkeletonCard({ label = 'Yükleniyor…', lines = 3 }: { label?: string; lines?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]"
    >
      <span className="sr-only">{label}</span>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-8 w-2/3" />
      <div className="mt-5 space-y-2.5">
        {Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} className={`h-3 ${i === lines - 1 ? 'w-1/2' : 'w-full'}`} />
        ))}
      </div>
    </div>
  );
}
