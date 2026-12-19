/** Onceki cagri bitmeden gelen cagrilari yok sayar (cift tiklama engeli). */
export function singleFlight<A extends unknown[]>(fn: (...args: A) => Promise<void>) {
  let running = false;
  return async (...args: A): Promise<void> => {
    if (running) return;
    running = true;
    try {
      await fn(...args);
    } finally {
      running = false;
    }
  };
}
