import { useCallback, useState } from 'react';
import { errorMessage } from '../services/api.ts';
import { singleFlight } from '../services/singleFlight.ts';

/** Form gonderimi: ayni anda tek istek, bekleme ve hata durumu. */
export function useSubmit() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [run] = useState(() =>
    singleFlight(async (action: () => Promise<void>) => {
      setPending(true);
      setError(null);
      try {
        await action();
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setPending(false);
      }
    }),
  );
  const clearError = useCallback(() => setError(null), []);
  return { pending, error, run, clearError };
}
