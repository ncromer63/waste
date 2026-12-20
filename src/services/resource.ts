import { errorMessage } from './api.ts';

export interface ResourceState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/**
 * Veri yukler, istenirse araliklarla yeniler. Yenileme hatasinda eski veri korunur.
 * Gec gelen eski yanit, daha yeni istegin sonucunu ezmez.
 * Yoklamada veri degismediyse ekran yeniden cizilmez; sekme arka plandayken istek atilmaz.
 */
export function createResource<T>(
  load: () => Promise<T>,
  onChange: (state: ResourceState<T>) => void,
  pollMs?: number,
) {
  let latest = 0;
  let stopped = false;
  let data: T | null = null;
  let shown = '';
  let timer: ReturnType<typeof setTimeout> | undefined;

  function schedule(): void {
    if (pollMs === undefined) return;
    timer = setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) schedule();
      else void refresh();
    }, pollMs);
  }

  async function refresh(): Promise<void> {
    clearTimeout(timer);
    if (stopped) return;
    const current = ++latest;
    if (data === null) onChange({ data, error: null, loading: true });
    let error: string | null = null;
    try {
      const result = await load();
      if (stopped || current !== latest) return;
      data = result;
    } catch (e) {
      if (stopped || current !== latest) return;
      error = errorMessage(e);
    }
    const next = pollMs === undefined ? '' : JSON.stringify([data, error]);
    if (pollMs === undefined || next !== shown) onChange({ data, error, loading: false });
    shown = next;
    schedule();
  }

  return {
    refresh,
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
