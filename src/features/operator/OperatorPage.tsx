import { useState, type FormEvent } from 'react';
import { Button, Field } from '../../components/ui/controls.tsx';
import { DemoTag, EmptyState, ErrorNotice, Loading, SuccessNotice } from '../../components/ui/feedback.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { ApiError } from '../../services/api.ts';
import { formatCo2e, formatDate, formatKg, formatPoints } from '../../services/format.ts';
import type { Deposit, Quality, WeightSource } from '../../services/types.ts';
import { parseWeight, validateReason } from '../../services/validation.ts';
import { getPendingDeposits, rejectDeposit, verifyDeposit } from '../../services/waste.ts';

const POLL_MS = 3000;

type Notice = { kind: 'success' | 'error'; text: string };

/** Sunucunun dondurdugu sonucu ozetler; burada hesap yapilmaz. */
export function verifiedMessage(d: Deposit): string {
  const parts = [`${formatKg(d.verifiedWeightKg ?? d.declaredWeightKg)} doğrulandı`];
  if (d.points != null) parts.push(formatPoints(d.points));
  if (d.co2eAvoidedKg != null) parts.push(`önlenen emisyon tahmini ${formatCo2e(d.co2eAvoidedKg)}`);
  return parts.join(' · ');
}

export function OperatorPage() {
  const queue = useResource(getPendingDeposits, POLL_MS);
  const [notice, setNotice] = useState<Notice | null>(null);

  const settle = (next: Notice) => {
    setNotice(next);
    queue.refresh();
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-deep">Bekleyen teslimler</h1>
      {notice?.kind === 'success' ? <SuccessNotice>{notice.text}</SuccessNotice> : null}
      {notice?.kind === 'error' ? <ErrorNotice message={notice.text} /> : null}
      {queue.error ? <ErrorNotice message={queue.error} onRetry={queue.refresh} /> : null}
      {queue.loading ? <Loading /> : null}
      {queue.data?.length === 0 ? (
        <EmptyState title="Bekleyen teslim yok">Yeni kayıtlar burada kendiliğinden görünür.</EmptyState>
      ) : null}
      <ul className="space-y-4">
        {queue.data?.map((d) => (
          <li key={d.id}>
            <PendingDeposit deposit={d} onSettled={settle} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PendingDeposit({ deposit, onSettled }: { deposit: Deposit; onSettled: (notice: Notice) => void }) {
  const [weight, setWeight] = useState('');
  const [quality, setQuality] = useState<Quality>('normal');
  const [source, setSource] = useState<WeightSource>('MANUAL');
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const { pending, error, run } = useSubmit();

  const parsed = parseWeight(weight);
  const reasonError = validateReason(reason);

  /** 409: kayit baska yerde sonuclanmis. Kart listeden cikacagi icin mesaj sayfada gosterilir. */
  async function settleWith(action: () => Promise<string>) {
    try {
      onSettled({ kind: 'success', text: await action() });
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 409) throw e;
      onSettled({ kind: 'error', text: e.message });
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setShowErrors(true);
    if (rejecting) {
      if (reasonError) return;
      void run(() =>
        settleWith(async () => {
          await rejectDeposit(deposit.id, reason.trim());
          return 'Teslim reddedildi.';
        }),
      );
      return;
    }
    if (!parsed.ok) return;
    const input = { verifiedWeightKg: parsed.value, quality, weightSource: source };
    void run(() => settleWith(async () => verifiedMessage(await verifyDeposit(deposit.id, input))));
  }

  function toggleRejecting() {
    setRejecting((r) => !r);
    setShowErrors(false);
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-ink/10">
      <div>
        <h2 className="font-semibold text-deep">
          {deposit.wasteType.name}, beyan {formatKg(deposit.declaredWeightKg)} {deposit.isDemo ? <DemoTag /> : null}
        </h2>
        <p className="text-sm text-ink/80">
          {deposit.collectionPoint.name} · {formatDate(deposit.createdAt)}
        </p>
      </div>
      {error ? <ErrorNotice message={error} /> : null}

      {rejecting ? (
        <Field label="Ret gerekçesi" error={showErrors ? reasonError : null} hint="Vatandaş bu gerekçeyi görür.">
          {(c) => <textarea {...c} rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tartılan ağırlık (kg)" error={showErrors && !parsed.ok ? parsed.error : null}>
            {(c) => (
              <input {...c} inputMode="decimal" autoComplete="off" value={weight} onChange={(e) => setWeight(e.target.value)} />
            )}
          </Field>
          <Field label="Kalite">
            {(c) => (
              <select {...c} value={quality} onChange={(e) => setQuality(e.target.value as Quality)}>
                <option value="good">İyi</option>
                <option value="normal">Normal</option>
                <option value="low">Düşük</option>
              </select>
            )}
          </Field>
          <Field label="Ağırlık kaynağı">
            {(c) => (
              <select {...c} value={source} onChange={(e) => setSource(e.target.value as WeightSource)}>
                <option value="MANUAL">Görevli tartımı</option>
                <option value="SIMULATED">Simüle (DEMO)</option>
              </select>
            )}
          </Field>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant={rejecting ? 'danger' : 'primary'} disabled={pending}>
          {pending ? 'Gönderiliyor…' : rejecting ? 'Teslimi reddet' : 'Doğrula'}
        </Button>
        <Button variant="secondary" disabled={pending} onClick={toggleRejecting}>
          {rejecting ? 'Vazgeç' : 'Reddet'}
        </Button>
      </div>
    </form>
  );
}
