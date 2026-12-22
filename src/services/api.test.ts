import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import contract from '../../contracts/openapi.yaml?raw';
import { api, errorMessage, setApiMode, setUnauthorizedHandler } from './api.ts';
import { resetMockStore } from './mockApi.ts';

function stubFetch(respond: () => Response | Promise<Response>) {
  const mock = vi.fn(async (_url: string, _init?: RequestInit) => respond());
  vi.stubGlobal('fetch', mock);
  return mock;
}

beforeEach(() => setApiMode('live'));

afterEach(() => {
  vi.unstubAllGlobals();
  setUnauthorizedHandler(() => {});
});

describe('API istemcisi', () => {
  it('cookie ve JSON govdesi gonderir', async () => {
    const mock = stubFetch(() => Response.json({ id: 'd1' }, { status: 201 }));
    await api.createDeposit({ wasteTypeId: 'w', collectionPointId: 'p', declaredWeightKg: 3 });
    const [url, init] = mock.mock.calls[0]!;
    expect(url).toBe('/api/v1/deposits');
    expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
    expect(JSON.parse(String(init?.body))).toEqual({ wasteTypeId: 'w', collectionPointId: 'p', declaredWeightKg: 3 });
  });

  it('collectionPriority GET /operator/collection-priority ucunu cagirir', async () => {
    const mock = stubFetch(() => Response.json([]));
    await api.collectionPriority();
    const [url, init] = mock.mock.calls[0]!;
    expect(url).toBe('/api/v1/operator/collection-priority');
    expect(init).toMatchObject({ method: 'GET', credentials: 'include' });
  });

  it('204 yanitini kabul eder (logout ve erase)', async () => {
    stubFetch(() => new Response(null, { status: 204 }));
    await expect(api.logout()).resolves.toBeUndefined();
    await expect(api.eraseMe({ confirm: 'SIL' })).resolves.toBeUndefined();
  });

  it('sunucunun Turkce hata mesajini korur', async () => {
    stubFetch(() =>
      Response.json({ error: { code: 'DEPOSIT_ALREADY_VERIFIED', message: 'Daha önce doğrulanmıştır.' } }, { status: 409 }),
    );
    await expect(api.rejectDeposit('d1', { reason: 'abc' })).rejects.toMatchObject({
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
    await expect(api.myDeposits()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('yalniz 401 oturumu dusurur', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    stubFetch(() => Response.json({}, { status: 403 }));
    await expect(api.citizenSummary()).rejects.toThrow();
    expect(handler).not.toHaveBeenCalled();
    stubFetch(() => Response.json({}, { status: 401 }));
    await expect(api.citizenSummary()).rejects.toThrow();
    expect(handler).toHaveBeenCalledOnce();
  });

  it('teknik hata ayrintisini kullaniciya sizdirmaz', () => {
    expect(errorMessage(new Error('x is undefined'))).toBe('Beklenmeyen bir hata oluştu.');
  });

  it('cagrilan her uc sozlesmede ayni metotla vardir', async () => {
    const mock = stubFetch(() => Response.json({}));
    const { get: _get, post: _post, healthLive, ...endpoints } = api;
    await healthLive();
    await endpoints.health();
    await endpoints.me();
    await endpoints.login({ email: '', password: '' });
    await endpoints.register({ name: '', email: '', password: '' });
    await endpoints.logout();
    await endpoints.wasteTypes();
    await endpoints.collectionPoints();
    await endpoints.createDeposit({ wasteTypeId: '', collectionPointId: '', declaredWeightKg: 1 });
    await endpoints.myDeposits();
    await endpoints.citizenSummary();
    await endpoints.pointTransactions();
    await endpoints.operatorDeposits('PENDING');
    await endpoints.verifyDeposit('ID', { verifiedWeightKg: 1, quality: 'good', weightSource: 'MANUAL' });
    await endpoints.rejectDeposit('ID', { reason: 'abc' });
    await endpoints.collectionPriority();
    await endpoints.adminDashboard();
    await endpoints.latestScaleReading('p');
    await endpoints.depositById('ID');
    // 0.2.0 (V5) uclari
    await endpoints.transparencyDays();
    await endpoints.transparencyDay('DATE');
    await endpoints.transparencySummary();
    await endpoints.transparencyStats();
    await endpoints.myReceipts();
    await endpoints.receiptById('EVENT_ID');
    await endpoints.eraseMe({ confirm: 'SIL' });
    await endpoints.myLoyalty();
    await endpoints.myLimits();
    await endpoints.createOrg({ name: 'Test', type: 'KAMPUS' });
    await endpoints.myOrgs();
    await endpoints.createOrgInvite('ORG_ID');
    await endpoints.joinOrg({ code: '12345678' });
    await endpoints.orgDashboard('ORG_ID');
    await endpoints.rewardOffers();
    await endpoints.redeemOffer('OFFER_ID', { idempotencyKey: '12345678' });
    await endpoints.myRedemptions();
    // Yeni uc eklenirse bu sayi tutmaz ve test guncellenmeden gecmez.
    expect(mock).toHaveBeenCalledTimes(Object.keys(endpoints).length + 1);

    for (const [url, init] of mock.mock.calls) {
      const path = url
        .replace('/api/v1', '')
        .replace(/\?.*/, '')
        .replace(/\/ID\b/, '/{id}')
        .replace(/\/DATE\b/, '/{date}')
        .replace(/\/EVENT_ID\b/, '/{eventId}')
        .replace(/\/ORG_ID\b/, '/{orgId}')
        .replace(/\/OFFER_ID\b/, '/{offerId}');
      const block = contract.split(/\r?\n(?=  \/)/).find((b) => b.startsWith(`  ${path}:`));
      expect(block, path).toBeDefined();
      expect(block, path).toContain(`\n    ${String(init?.method).toLowerCase()}:`);
    }
  });

  it('DEMO modunda aga cikmaz, oturum dusmesini yine bildirir', async () => {
    const mock = stubFetch(() => Response.json({}));
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    setApiMode('demo');
    resetMockStore(null);
    await expect(api.me()).rejects.toMatchObject({ status: 401 });
    expect(handler).toHaveBeenCalledOnce();
    expect(mock).not.toHaveBeenCalled();
  });

  it('eski moddan gec gelen 401 yeni oturumu dusurmez', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    stubFetch(() => Response.json({}, { status: 401 }));
    const late = api.me();
    setApiMode('demo');
    await expect(late).rejects.toMatchObject({ status: 401 });
    expect(handler).not.toHaveBeenCalled();
  });
});
