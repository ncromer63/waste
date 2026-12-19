import { useEffect, useState } from 'react';
import { StatCard } from '../../components/ui/StatCard.tsx';
import { api, ApiError } from '../../services/api.ts';

type State = { kind: 'loading' } | { kind: 'ok' } | { kind: 'error'; message: string };

/** V0 kapisi: frontend proxy uzerinden backend'e ulasiyor mu? */
export function StatusPage() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    api
      .get<{ status: string }>('/health')
      .then(() => setState({ kind: 'ok' }))
      .catch((e: unknown) =>
        setState({ kind: 'error', message: e instanceof ApiError ? e.message : 'Backend erisilemiyor.' }),
      );
  }, []);

  const value = state.kind === 'loading' ? 'Kontrol ediliyor…' : state.kind === 'ok' ? 'Çalışıyor' : 'Hata';
  return (
    <section className="grid gap-4 sm:grid-cols-2">
      <StatCard label="Backend durumu" value={value} hint={state.kind === 'error' ? state.message : undefined} emphasis />
      <p className="text-sm text-ink/70 sm:col-span-2">Bugünün atıkları, yarının enerjisi.</p>
    </section>
  );
}
