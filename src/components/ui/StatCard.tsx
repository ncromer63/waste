interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  emphasis?: boolean;
}

/** Ozet karti. emphasis: ana metrik (onlenen CO2e) icin buyuk gosterim. */
export function StatCard({ label, value, hint, emphasis = false }: StatCardProps) {
  return (
    <div className={`rounded-xl border border-support bg-white p-4 shadow-sm ${emphasis ? 'sm:col-span-2' : ''}`}>
      <div className="text-sm text-ink/80">{label}</div>
      <div className={`font-bold text-brand ${emphasis ? 'text-4xl' : 'text-2xl'}`}>{value}</div>
      {hint ? <div className="mt-1 text-xs text-ink/80">{hint}</div> : null}
    </div>
  );
}
