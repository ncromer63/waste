import { useEffect, useState } from 'react';
import { useAuth } from '../../app/AuthContext.tsx';
import { api } from '../../services/api.ts';

type HealthStatus = 'checking' | 'ok' | 'offline';

/** Kucuk sistem durumu cipi (footer ve ana sayfa alt kismi). */
export function SystemStatusChip() {
  const { mode } = useAuth();
  const [status, setStatus] = useState<HealthStatus>('checking');

  useEffect(() => {
    let active = true;
    api
      .healthLive()
      .then(() => {
        if (active) setStatus('ok');
      })
      .catch(() => {
        if (active) setStatus('offline');
      });
    return () => {
      active = false;
    };
  }, [mode]);

  const dotClass =
    status === 'ok' ? 'bg-accent' : status === 'checking' ? 'bg-ink/30' : 'bg-ink/40';
  const text =
    status === 'ok'
      ? 'Sistem durumu: Çevrimiçi'
      : status === 'checking'
        ? 'Sistem durumu: Kontrol ediliyor'
        : mode === 'demo'
          ? 'Sistem durumu: Demo modu'
          : 'Sistem durumu: Bağlantı yok';

  return (
    <span
      role="status"
      className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-1 text-xs font-medium text-ink/80"
    >
      <span className={`h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
