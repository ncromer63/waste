import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './api.ts';
import { cachedResource, clearResourceCache, createResource, type ResourceState } from './resource.ts';
import { singleFlight } from './singleFlight.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('veri yukleme', () => {
  it('araliklarla yeniler, durdurulunca biter', async () => {
    const load = vi.fn(async () => 1);
    const resource = createResource(load, () => {}, 3000);
    await resource.refresh();
    await vi.advanceTimersByTimeAsync(6000);
    expect(load).toHaveBeenCalledTimes(3);
    resource.stop();
    await vi.advanceTimersByTimeAsync(9000);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('yenileme hatasinda eski veriyi korur, sonra toparlanir', async () => {
    const states: ResourceState<string>[] = [];
    const load = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('ilk')
      .mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'yok'))
      .mockResolvedValue('son');
    const resource = createResource(load, (s) => states.push(s), 3000);
    await resource.refresh();
    await vi.advanceTimersByTimeAsync(3000);
    expect(states.at(-1)).toEqual({ data: 'ilk', error: 'yok', loading: false });
    await vi.advanceTimersByTimeAsync(3000);
    expect(states.at(-1)).toEqual({ data: 'son', error: null, loading: false });
    resource.stop();
  });

  it('yoklamada veri degismediyse ekrani yeniden cizdirmez', async () => {
    const onChange = vi.fn();
    const load = vi.fn(async () => ({ puan: load.mock.calls.length < 3 ? 1 : 2 }));
    const resource = createResource(load, onChange, 3000);
    await resource.refresh();
    const first = onChange.mock.calls.length;
    await vi.advanceTimersByTimeAsync(3000);
    expect(load).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenCalledTimes(first);
    await vi.advanceTimersByTimeAsync(3000);
    expect(onChange).toHaveBeenCalledTimes(first + 1);
    resource.stop();
  });

  it('sayfaya donunce son veriyi gosterir, oturum degisince siler', async () => {
    const load = vi.fn(async () => 'ada');
    await createResource(load, () => {}).refresh();
    expect(cachedResource(load)).toBe('ada');
    const states: ResourceState<string>[] = [];
    await createResource(load, (s) => states.push(s)).refresh();
    expect(states.some((s) => s.loading)).toBe(false);
    clearResourceCache();
    expect(cachedResource(load)).toBeNull();
  });

  it('oturum degisirken yoldaki yanit yeni kullaniciya saklanmaz', async () => {
    let finish: (v: string) => void = () => {};
    const load = () => new Promise<string>((resolve) => (finish = resolve));
    const pending = createResource(load, () => {}).refresh();
    clearResourceCache();
    finish('onceki kullanici');
    await pending;
    expect(cachedResource(load)).toBeNull();
  });

  it('sekme arka plandayken istek atmaz, donunce surdurur', async () => {
    const doc = { hidden: true };
    vi.stubGlobal('document', doc);
    const load = vi.fn(async () => 1);
    const resource = createResource(load, () => {}, 3000);
    await resource.refresh();
    await vi.advanceTimersByTimeAsync(9000);
    expect(load).toHaveBeenCalledTimes(1);
    doc.hidden = false;
    await vi.advanceTimersByTimeAsync(3000);
    expect(load).toHaveBeenCalledTimes(2);
    resource.stop();
    vi.unstubAllGlobals();
  });

  it('gec gelen eski yanit yenisini ezmez', async () => {
    const resolvers: ((v: string) => void)[] = [];
    const states: ResourceState<string>[] = [];
    const resource = createResource(
      () => new Promise<string>((resolve) => resolvers.push(resolve)),
      (s) => states.push(s),
    );
    const first = resource.refresh();
    const second = resource.refresh();
    resolvers[1]!('yeni');
    await second;
    resolvers[0]!('eski');
    await first;
    expect(states.at(-1)?.data).toBe('yeni');
  });
});

describe('cift tiklama (T-23)', () => {
  it('istek surerken ikinci cagri gitmez, hatadan sonra tekrar denenebilir', async () => {
    let fail: (e: Error) => void = () => {};
    const send = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    const submit = singleFlight(send);
    const first = submit();
    await submit();
    expect(send).toHaveBeenCalledTimes(1);
    fail(new Error('x'));
    await expect(first).rejects.toThrow('x');
    void submit();
    expect(send).toHaveBeenCalledTimes(2);
  });
});
