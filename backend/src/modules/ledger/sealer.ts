import { sealUnsealedPastDays } from './service.ts';

export const SEAL_INTERVAL_MS = 5 * 60 * 1000;

export interface SealScheduler {
  /** Zamanlayiciyi durdurur; calisan tur varsa bitmesini bekler. */
  stop: () => Promise<void>;
}

export interface SealSchedulerOptions {
  intervalMs?: number;
  now?: () => Date;
  /** Test icin enjekte edilebilir; varsayilan gercek muhurleme. */
  seal?: (now: Date) => Promise<void>;
  onError?: (error: unknown) => void;
}

function defaultOnError(error: unknown): void {
  // Hata ayrintisi (DB yolu, sorgu) loga tasinmaz; yalniz tur.
  console.error('Muhurleme turu basarisiz:', error instanceof Error ? error.name : 'bilinmeyen hata');
}

/**
 * Gecmis gunleri sunucu acilisinda ve her `intervalMs`'de muhurler (istek yolundan cikarildi).
 * Zamanlayici unref'tir: surecin kapanmasini engellemez. Turlar ust uste binmez.
 */
export function startSealScheduler(options: SealSchedulerOptions = {}): SealScheduler {
  const now = options.now ?? (() => new Date());
  const seal = options.seal ?? sealUnsealedPastDays;
  const onError = options.onError ?? defaultOnError;
  let running: Promise<void> | null = null;

  const tick = (): void => {
    if (running) return;
    running = seal(now())
      .catch(onError)
      .finally(() => {
        running = null;
      });
  };

  tick();
  const timer = setInterval(tick, options.intervalMs ?? SEAL_INTERVAL_MS);
  timer.unref();

  return {
    stop: async () => {
      clearInterval(timer);
      await running;
    },
  };
}
