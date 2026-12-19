import { afterEach, describe, expect, it, vi } from 'vitest';
import contract from '../../contracts/openapi.yaml?raw';
import { api, errorMessage, setUnauthorizedHandler } from './api.ts';
import * as waste from './waste.ts';

function stubFetch(respond: () => Response | Promise<Response>) {
  const mock = vi.fn(async (_url: string, _init?: RequestInit) => respond());
  vi.stubGlobal('fetch', mock);
  return mock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  setUnauthorizedHandler(() => {});
});

describe('API istemcisi', () => {
  it('cookie ve JSON govdesi gonderir', async () => {
    const mock = stubFetch(() => Response.json({ id: 'd1' }, { status: 201 }));
    await waste.createDeposit({ wasteTypeId: 'w', collectionPointId: 'p', declaredWeightKg: 3 });
    const [url, init] = mock.mock.calls[0]!;
    expect(url).toBe('/api/v1/deposits');
    expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
    expect(JSON.parse(String(init?.body))).toEqual({ wasteTypeId: 'w', collectionPointId: 'p', declaredWeightKg: 3 });
  });

  it('204 yanitini kabul eder', async () => {
    stubFetch(() => new Response(null, { status: 204 }));
    await expect(waste.logout()).resolves.toBeUndefined();
  });

  it('sunucunun Turkce hata mesajini korur', async () => {
    stubFetch(() =>
      Response.json({ error: { code: 'DEPOSIT_ALREADY_VERIFIED', message: 'Daha önce doğrulanmıştır.' } }, { status: 409 }),
    );
    await expect(waste.rejectDeposit('d1', 'abc')).rejects.toMatchObject({
      status: 409,
      code: 'DEPOSIT_ALREADY_VERIFIED',
      message: 'Daha önce doğrulanmıştır.',
    });
  });

  it('ag hatasini ve govdesiz proxy hatasini anlasilir mesaja cevirir', async () => {
    stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(api.get('/health')).rejects.toMatchObject({ code: 'NETWORK_ERROR', message: /ulaşılamıyor/ });
    stubFetch(() => new Response('', { status: 500 }));
    await expect(api.get('/health')).rejects.toMatchObject({ status: 500, message: /ulaşılamıyor/ });
  });

  it('bozuk basarili yaniti veri gibi dondurmez', async () => {
    stubFetch(() => new Response('<html>', { status: 200 }));
    await expect(waste.getMyDeposits()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('yalniz 401 oturumu dusurur', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    stubFetch(() => Response.json({}, { status: 403 }));
    await expect(waste.getMySummary()).rejects.toThrow();
    expect(handler).not.toHaveBeenCalled();
    stubFetch(() => Response.json({}, { status: 401 }));
    await expect(waste.getMySummary()).rejects.toThrow();
    expect(handler).toHaveBeenCalledOnce();
  });

  it('teknik hata ayrintisini kullaniciya sizdirmaz', () => {
    expect(errorMessage(new Error('x is undefined'))).toBe('Beklenmeyen bir hata oluştu.');
  });

  it('cagrilan her uc sozlesmede ayni metotla vardir', async () => {
    const mock = stubFetch(() => Response.json({}));
    await waste.getMe();
    await waste.login({ email: '', password: '' });
    await waste.register({ name: '', email: '', password: '' });
    await waste.logout();
    await waste.getWasteTypes();
    await waste.getCollectionPoints();
    await waste.createDeposit({ wasteTypeId: '', collectionPointId: '', declaredWeightKg: 1 });
    await waste.getMyDeposits();
    await waste.getMySummary();
    await waste.getPendingDeposits();
    await waste.verifyDeposit('ID', { verifiedWeightKg: 1, quality: 'good', weightSource: 'MANUAL' });
    await waste.rejectDeposit('ID', 'abc');
    expect(mock).toHaveBeenCalledTimes(Object.keys(waste).length);

    for (const [url, init] of mock.mock.calls) {
      const path = url.replace('/api/v1', '').replace(/\?.*/, '').replace('/ID/', '/{id}/');
      const block = contract.split(/\r?\n(?=  \/)/).find((b) => b.startsWith(`  ${path}:`));
      expect(block, path).toBeDefined();
      expect(block, path).toContain(`\n    ${String(init?.method).toLowerCase()}:`);
    }
  });
});
