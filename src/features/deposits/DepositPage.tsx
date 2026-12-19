import { useState, type FormEvent } from 'react';
import { Button, Field } from '../../components/ui/controls.tsx';
import { EmptyState, ErrorNotice, Loading, SuccessNotice } from '../../components/ui/feedback.tsx';
import { useResource } from '../../hooks/useResource.ts';
import { useSubmit } from '../../hooks/useSubmit.ts';
import { formatPoints } from '../../services/format.ts';
import type { CollectionPoint, WasteType } from '../../services/types.ts';
import { parseWeight } from '../../services/validation.ts';
import { createDeposit, getCollectionPoints, getMyDeposits, getWasteTypes } from '../../services/waste.ts';
import { DepositList } from './DepositList.tsx';
import { estimatePoints } from './estimate.ts';

const loadOptions = async () => {
  const [wasteTypes, points] = await Promise.all([getWasteTypes(), getCollectionPoints()]);
  return { wasteTypes, points };
};

export function DepositPage() {
  const options = useResource(loadOptions);
  const history = useResource(getMyDeposits);

  return (
    <div className="space-y-8">
      <section className="max-w-xl space-y-4">
        <h1 className="text-2xl font-bold text-deep">Teslim oluştur</h1>
        <p className="rounded-lg border-l-4 border-accent bg-support p-3 text-deep">
          Yenilebilir durumdaki gıdayı atık olarak teslim etmeyin.
        </p>
        {options.error ? <ErrorNotice message={options.error} onRetry={options.refresh} /> : null}
        {options.loading ? <Loading /> : null}
        {options.data ? (
          options.data.wasteTypes.length === 0 || options.data.points.length === 0 ? (
            <EmptyState title="Şu anda teslim alınamıyor">Aktif atık türü veya toplama noktası yok.</EmptyState>
          ) : (
            <DepositForm {...options.data} onCreated={history.refresh} />
          )
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-deep">Teslim geçmişi</h2>
        {history.error ? <ErrorNotice message={history.error} onRetry={history.refresh} /> : null}
        {history.loading ? <Loading /> : null}
        {history.data?.length === 0 ? <EmptyState title="Henüz tesliminiz yok" /> : null}
        {history.data && history.data.length > 0 ? <DepositList deposits={history.data} /> : null}
      </section>
    </div>
  );
}

interface DepositFormProps {
  wasteTypes: WasteType[];
  points: CollectionPoint[];
  onCreated: () => void;
}

export function DepositForm({ wasteTypes, points, onCreated }: DepositFormProps) {
  const [wasteTypeId, setWasteTypeId] = useState('');
  const [collectionPointId, setCollectionPointId] = useState('');
  const [weight, setWeight] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [created, setCreated] = useState(false);
  const { pending, error, run } = useSubmit();

  const parsed = parseWeight(weight);
  const wasteType = wasteTypes.find((t) => t.id === wasteTypeId);

  function submit(e: FormEvent) {
    e.preventDefault();
    setCreated(false);
    setShowErrors(true);
    if (!parsed.ok || wasteTypeId === '' || collectionPointId === '') return;
    const input = { wasteTypeId, collectionPointId, declaredWeightKg: parsed.value };
    void run(async () => {
      await createDeposit(input);
      setCreated(true);
      setShowErrors(false);
      setWeight('');
      onCreated();
    });
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      {created ? (
        <SuccessNotice>Teslim kaydınız oluştu. Atığı noktaya götürün; görevli tartıp doğrulayacak.</SuccessNotice>
      ) : null}
      {error ? <ErrorNotice message={error} /> : null}
      <Field label="Atık türü" error={showErrors && wasteTypeId === '' ? 'Atık türünü seçin.' : null}>
        {(c) => (
          <select {...c} value={wasteTypeId} onChange={(e) => setWasteTypeId(e.target.value)}>
            <option value="">Seçin</option>
            {wasteTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Toplama noktası" error={showErrors && collectionPointId === '' ? 'Toplama noktasını seçin.' : null}>
        {(c) => (
          <select {...c} value={collectionPointId} onChange={(e) => setCollectionPointId(e.target.value)}>
            <option value="">Seçin</option>
            {points.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field
        label="Tahmini ağırlık (kg)"
        error={showErrors && !parsed.ok ? parsed.error : null}
        hint="En fazla 50 kg, örneğin 2,8."
      >
        {(c) => (
          <input {...c} inputMode="decimal" autoComplete="off" value={weight} onChange={(e) => setWeight(e.target.value)} />
        )}
      </Field>
      {parsed.ok && wasteType ? (
        <p className="text-ink">
          Tahmini puan:{' '}
          <strong className="text-brand">{formatPoints(estimatePoints(parsed.value, wasteType.pointFactor))}</strong>{' '}
          (normal kalite için). Kesin puan, görevli tartımından sonra belli olur. Puanın parasal değeri yoktur.
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? 'Gönderiliyor…' : 'Teslim kaydı oluştur'}
      </Button>
    </form>
  );
}
