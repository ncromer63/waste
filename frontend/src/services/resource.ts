import { errorMessage } from './api.ts';

export interface ResourceState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/** Sayfaya donunce bos ekran yerine son veri gorunsun diye yalniz bellekte tutulur. */
const cache = new Map<unknown, unknown>();
let epoch = 0;

/** Oturum veya mod degisince cagrilir: onceki kullanicinin verisi ve yoldaki yanitlari kalmaz. */
export function clearResourceCache(): void {
  cache.clear();
  epoch++;
}

/** Istek baslarken alinir; arada oturum degistiyse gelen yanit saklanmaz. */
export function cacheWriter(key: unknown): (value: unknown) => void {
  const started = epoch;
  return (value) => {
    if (started === epoch) cache.set(key, value);
  };
}

export function cachedResource<T>(key: unknown): T | null {
  return (cache.get(key) as T | undefined) ?? null;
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
  let data: T | null = cachedResource<T>(load);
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
    const remember = cacheWriter(load);
    try {
      const result = await load();
      if (stopped || current !== latest) return;
      data = result;
      remember(result);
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
