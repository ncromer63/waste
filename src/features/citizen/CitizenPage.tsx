import { Link } from 'react-router';
import { DemoTag, EmptyState, ErrorNotice, Loading } from '../../components/ui/feedback.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { formatCo2e, formatKg, formatKwh, formatPoints } from '../../services/format.ts';
import type { CitizenSummary } from '../../services/types.ts';
import { getMyDeposits, getMySummary } from '../../services/waste.ts';
import { DepositList, isDemoDeposit } from '../deposits/DepositList.tsx';

const POLL_MS = 3000;
const RECENT_COUNT = 5;

export function CitizenPage() {
  const summary = useResource(getMySummary, POLL_MS);
  const deposits = useResource(getMyDeposits, POLL_MS);
  const includesDemo = deposits.data?.some((d) => d.status === 'VERIFIED' && isDemoDeposit(d)) ?? false;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-deep">İklim katkınız</h1>
        <Link
          to="/teslim"
          className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 font-semibold text-white hover:bg-deep"
        >
          Teslim oluştur
        </Link>
      </div>

      {summary.error ? <ErrorNotice message={summary.error} onRetry={summary.refresh} /> : null}
      {summary.loading ? <Loading /> : null}
      {summary.data ? <ImpactSummary summary={summary.data} includesDemo={includesDemo} /> : null}

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-bold text-deep">Son teslimler</h2>
          <Link to="/teslim" className="text-brand underline">
            Tümünü gör
          </Link>
        </div>
        {deposits.error ? <ErrorNotice message={deposits.error} onRetry={deposits.refresh} /> : null}
        {deposits.loading ? <Loading /> : null}
        {deposits.data?.length === 0 ? (
          <EmptyState title="Henüz tesliminiz yok">İlk teslim kaydınızı oluşturun, katkınız burada görünsün.</EmptyState>
        ) : null}
        {deposits.data && deposits.data.length > 0 ? (
          <DepositList deposits={deposits.data.slice(0, RECENT_COUNT)} />
        ) : null}
      </section>
    </div>
  );
}

export function ImpactSummary({ summary, includesDemo }: { summary: CitizenSummary; includesDemo: boolean }) {
  const { methodology } = summary;
  return (
    <section className="overflow-hidden rounded-2xl bg-deep text-white">
      <div className="space-y-2 p-5 sm:p-8">
        <p className="font-semibold">Önlenen emisyon, tahmini potansiyel</p>
        <p className="text-5xl font-bold tracking-tight text-accent sm:text-7xl">{formatCo2e(summary.co2eAvoidedKg)}</p>
        <p>
          Yalnız doğrulanmış teslimlerden hesaplanır.
          {summary.pendingCount > 0 ? ` ${summary.pendingCount} tesliminiz doğrulanmayı bekliyor.` : null}
        </p>
        {includesDemo ? (
          <p className="inline-block rounded bg-white px-2 py-1 text-sm text-ink">
            <DemoTag /> Toplamlar demo verisi içerir.
          </p>
        ) : null}
      </div>
      <dl className="grid gap-px bg-white/25 sm:grid-cols-3">
        <Metric label="Puan" value={formatPoints(summary.pointsBalance)} note="Puanın parasal değeri yoktur." />
        <Metric label="Doğrulanmış atık" value={formatKg(summary.verifiedKg)} note="Görevlinin onayladığı ağırlık." />
        <Metric
          label="Teorik biyogaz enerjisi"
          value={formatKwh(summary.energyKwh)}
          note="Brüt kimyasal enerji, örnek katsayı. Elektrik üretimi değildir."
        />
      </dl>
      <p className="border-t border-white/25 p-5 text-sm sm:px-8">
        Kaynak: {methodology.climateSource}. Katsayı sürümü: {methodology.coefficientVersion}. Tüm türler için ABD
        ortalaması karma gıda atığı faktörü kullanılır; Türkiye saha ölçümü değildir.
      </p>
    </section>
  );
}

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="bg-deep p-5 sm:px-8">
      <dt className="text-sm">{label}</dt>
      <dd className="text-2xl font-bold">{value}</dd>
      <dd className="mt-1 text-sm">{note}</dd>
    </div>
  );
}
