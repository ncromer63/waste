import { errorMessage } from './api.ts';

export interface ResourceState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/**
 * Veri yukler, istenirse araliklarla yeniler. Yenileme hatasinda eski veri korunur.
 * Gec gelen eski yanit, daha yeni istegin sonucunu ezmez.
 */
export function createResource<T>(
  load: () => Promise<T>,
  onChange: (state: ResourceState<T>) => void,
  pollMs?: number,
) {
  let latest = 0;
  let stopped = false;
  let data: T | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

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
    onChange({ data, error, loading: false });
    if (pollMs !== undefined) timer = setTimeout(() => void refresh(), pollMs);
  }

  return {
    refresh,
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
