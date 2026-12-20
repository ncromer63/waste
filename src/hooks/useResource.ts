import { useCallback, useEffect, useRef, useState } from 'react';
import { cachedResource, createResource, type ResourceState } from '../services/resource.ts';

/** `load` sabit bir referans olmali (modul duzeyinde fonksiyon). */
export function useResource<T>(load: () => Promise<T>, pollMs?: number) {
  const [state, setState] = useState<ResourceState<T>>(() => {
    const data = cachedResource<T>(load);
    return { data, error: null, loading: data === null };
  });
  const current = useRef<ReturnType<typeof createResource<T>> | null>(null);

  useEffect(() => {
    const resource = createResource(load, setState, pollMs);
    current.current = resource;
    void resource.refresh();
    return () => resource.stop();
  }, [load, pollMs]);

  const refresh = useCallback(async () => {
    await current.current?.refresh();
  }, []);
  return { ...state, refresh };
}
