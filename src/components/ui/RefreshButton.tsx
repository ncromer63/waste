import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon.tsx';

/** Yanit aninda gelse bile simge bir tam tur doner; basildigi anlasilir. */
const MIN_SPIN_MS = 600;

export function RefreshButton({ onRefresh, label = 'Yenile' }: { onRefresh: () => void | Promise<void>; label?: string }) {
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function handleClick() {
    if (busy) return;
    setBusy(true);
    await Promise.allSettled([onRefresh(), new Promise((resolve) => setTimeout(resolve, MIN_SPIN_MS))]);
    if (mounted.current) setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      aria-busy={busy}
      className="gap-1.5 rounded-action border border-ink/15 bg-white px-4 text-sm font-medium text-deep transition hover:bg-support"
    >
      <Icon name="refresh-cw" className={`h-3.5 w-3.5 ${busy ? 'refresh-spin' : ''}`} />
      {label}
      <span role="status" className="sr-only">
        {busy ? 'Yenileniyor' : ''}
      </span>
    </button>
  );
}
