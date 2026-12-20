import { describe, expect, it } from 'vitest';
import { shareableOrigin } from '../features/jury/QrShareCard.tsx';
import { qrMatrix } from '../features/jury/qr.ts';
import { isIos } from './install.ts';

const workerSource = Object.values(
  import.meta.glob<string>('/public/sw.js', { query: '?raw', import: 'default', eager: true }),
)[0]!;

describe('telefona kurulum', () => {
  it('iPhone ve iPad taninir, Mac ve Android taninmaz', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
    expect(isIos('Mozilla/5.0 (Linux; Android 15)', 5)).toBe(false);
  });

  it('service worker /api, yazma ve baska adres isteklerine karismaz', () => {
    const handlers: Record<string, (event: unknown) => void> = {};
    const self = {
      location: { origin: 'https://waste.test' },
      addEventListener: (name: string, handler: (event: unknown) => void) => (handlers[name] = handler),
    };
    new Function('self', 'caches', workerSource)(self, { open: () => new Promise(() => {}) });
    const handled = (url: string, method = 'GET', mode = 'cors') => {
      let called = false;
      handlers.fetch!({ request: { url, method, mode }, respondWith: () => (called = true) });
      return called;
    };
    expect(handled('https://waste.test/api/v1/me/wallet')).toBe(false);
    expect(handled('https://waste.test/api/v1/health', 'GET', 'navigate')).toBe(false);
    expect(handled('https://waste.test/giris', 'POST', 'navigate')).toBe(false);
    expect(handled('https://baska.test/assets/a.js')).toBe(false);
    expect(handled('https://waste.test/assets/a.js')).toBe(true);
    expect(handled('https://waste.test/giris', 'GET', 'navigate')).toBe(true);
  });
});

describe('QR kart', () => {
  it('yalniz telefonun acabilecegi adres icin gosterilir', () => {
    expect(shareableOrigin('http://127.0.0.1:5173', '127.0.0.1')).toBeNull();
    expect(shareableOrigin('http://localhost:5173', 'localhost')).toBeNull();
    expect(shareableOrigin('https://waste.example', 'waste.example')).toBe('https://waste.example');
  });

  it('cikti, Nayuki QR kutuphanesiyle dogrulanan halinden sapmaz', async () => {
    const bits = qrMatrix('https://waste.example', 3).map((r) => r.map(Number).join('')).join('');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bits));
    expect([...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')).toBe('6650c067d6852ee5cc757f79ce1be53fdcbc3ba169d703095943c418061c9451');
  });
});
