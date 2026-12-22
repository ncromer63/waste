/** Chrome'un kurulum olayi; TypeScript'in DOM tiplerinde yoktur. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallWay = 'prompt' | 'ios' | 'none';

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Olay sayfa acilir acilmaz gelebilir; bu yuzden React'ten once dinlenir. */
export function listenForInstall(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** iPadOS kendini Mac olarak tanitir; dokunma noktasi ile ayrilir. */
export function isIos(userAgent: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

export function getInstallWay(): InstallWay {
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return 'none';
  if (deferred) return 'prompt';
  return isIos(navigator.userAgent, navigator.maxTouchPoints) ? 'ios' : 'none';
}

export async function promptInstall(): Promise<void> {
  const event = deferred;
  deferred = null;
  // Tarayici pencereyi acmazsa dugme hata firlatmasin; kart yeniden cizilir.
  await event?.prompt().catch(() => undefined);
  notify();
}

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    // Kayit basarisizsa uygulama yine calisir; yalniz cevrimdisi acilis olmaz.
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
