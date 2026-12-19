import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectMode } from '../../app/AuthContext.tsx';
import { setApiMode } from '../../services/api.ts';
import { loadDashboard } from './CitizenDashboardPage.tsx';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const failure = (status: number) => json(status, { error: { code: 'X', message: 'Sunucu mesajı' } });

/** Yol parcasina gore yanit verir; geri kalan her uc bos liste doner. */
function stubApi(replies: Record<string, () => Response>) {
  setApiMode('live');
  vi.stubGlobal('fetch', async (url: string) => {
    const key = Object.keys(replies).find((k) => url.includes(k));
    return key ? replies[key]!() : json(200, []);
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  setApiMode('demo');
});

describe('vatandas ozeti yuklenmesi', () => {
  it('404: ozet ucu yoksa teslimler yine gelir, hata sayilmaz', async () => {
    stubApi({ '/me/summary': () => failure(404), '/rewards': () => failure(404) });
    await expect(loadDashboard()).resolves.toMatchObject({
      deposits: [],
      summary: null,
      summaryUnavailable: true,
      summaryError: null,
      transactions: null,
    });
  });

  it('500: ozet hatasi gizlenmez', async () => {
    stubApi({ '/me/summary': () => failure(500) });
    await expect(loadDashboard()).resolves.toMatchObject({
      summaryUnavailable: false,
      summaryError: 'Sunucu mesajı',
      transactions: [],
    });
  });

  it('teslimler alinamazsa yukleme hata verir', async () => {
    stubApi({ '/deposits/me': () => failure(500) });
    await expect(loadDashboard()).rejects.toMatchObject({ status: 500 });
  });
});

describe('backend algilama', () => {
  it('ayaktaysa live, kapaliysa demo', async () => {
    stubApi({ '/health': () => json(200, { status: 'ok' }) });
    await expect(detectMode()).resolves.toBe('live');
    stubApi({ '/health': () => new Response(null, { status: 500 }) });
    await expect(detectMode()).resolves.toBe('demo');
  });

  it('yanit vermeyen sunucu acilisi bekletmez', async () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    await expect(detectMode(10)).resolves.toBe('demo');
  });
});
