// API istemcisi: contracts/openapi.yaml ile uyumlu. Tum istekler /api/v1 altinda, cookie ile.
// DEMO modu acikken sahte API (mockApi.ts) kullanilir; Canli modda gercek /api/v1 cagirilir.

import { ApiError, toApiError } from './apiError.ts';
import { mockRequest } from './mockApi.ts';
import type {
  AdminDashboard,
  CitizenSummary,
  CollectionPoint,
  Deposit,
  DepositIn,
  DepositStatus,
  LoginIn,
  PointTransaction,
  RegisterIn,
  RejectIn,
  ScaleLatest,
  User,
  VerifyIn,
  WasteType,
} from './types.ts';

export { ApiError, toApiError };

export type ApiMode = 'demo' | 'live';

const BASE = '/api/v1';

// Backend uclari henuz hazir olmadigi icin varsayilan DEMO. Backend hazir olunca 'live' yapilmali
// (sahte veri gercek API hatasini gizlememeli: frontend-gelistirici kurali).
let apiMode: ApiMode = 'demo';
const modeListeners = new Set<(mode: ApiMode) => void>();

export function getApiMode(): ApiMode {
  return apiMode;
}

export function setApiMode(next: ApiMode): void {
  apiMode = next;
  modeListeners.forEach((fn) => fn(next));
}

export function subscribeApiMode(listener: (mode: ApiMode) => void): () => void {
  modeListeners.add(listener);
  return () => modeListeners.delete(listener);
}

async function liveRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) throw toApiError(res.status, data);
  return data as T;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (apiMode === 'demo') {
    return mockRequest<T>(method, path, body);
  }
  return liveRequest<T>(method, path, body);
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),

  // Sozlesmedeki tipli uclar (contracts/openapi.yaml)
  healthLive: () => liveRequest<{ status: string }>('GET', '/health'),
  health: () => request<{ status: string }>('GET', '/health'),

  register: (body: RegisterIn) => request<User>('POST', '/auth/register', body),
  login: (body: LoginIn) => request<User>('POST', '/auth/login', body),
  logout: () => request<void>('POST', '/auth/logout'),
  me: () => request<User>('GET', '/auth/me'),

  wasteTypes: () => request<WasteType[]>('GET', '/waste-types'),
  collectionPoints: () => request<CollectionPoint[]>('GET', '/collection-points'),

  createDeposit: (body: DepositIn) => request<Deposit>('POST', '/deposits', body),
  myDeposits: (limit = 20) => request<Deposit[]>('GET', `/deposits/me?limit=${limit}`),
  depositById: (id: string) => request<Deposit>('GET', `/deposits/${encodeURIComponent(id)}`),

  operatorDeposits: (status?: DepositStatus) =>
    request<Deposit[]>('GET', status ? `/operator/deposits?status=${status}` : '/operator/deposits'),
  verifyDeposit: (id: string, body: VerifyIn) => request<Deposit>('POST', `/operator/deposits/${id}/verify`, body),
  rejectDeposit: (id: string, body: RejectIn) => request<Deposit>('POST', `/operator/deposits/${id}/reject`, body),

  citizenSummary: () => request<CitizenSummary>('GET', '/me/summary'),
  pointTransactions: () => request<PointTransaction[]>('GET', '/rewards/transactions'),

  adminDashboard: () => request<AdminDashboard>('GET', '/admin/dashboard'),
  latestScaleReading: (pointId: string) =>
    request<ScaleLatest>('GET', `/scale/latest?pointId=${encodeURIComponent(pointId)}`),
};
