// API istemcisi: contracts/openapi.yaml (0.2.0) ile uyumlu. Tum istekler /api/v1 altinda, cookie ile.
// DEMO modu acikken sahte API (mockApi.ts) kullanilir; Canli modda gercek /api/v1 cagirilir.

import { ApiError, errorMessage, toApiError, UNREACHABLE_MESSAGE } from './apiError.ts';
import { mockRequest } from './mockApi.ts';
import type {
  AdminDashboard,
  CitizenSummary,
  CollectionPoint,
  CollectionPriority,
  Deposit,
  DepositIn,
  DepositStatus,
  EraseIn,
  LoginIn,
  Loyalty,
  Membership,
  MyLimits,
  OrgDashboard,
  OrgInvite,
  OrgJoinIn,
  Organization,
  OrganizationIn,
  PointTransaction,
  PublicStat,
  Receipt,
  ReceiptPage,
  RedeemIn,
  Redemption,
  RegisterIn,
  RejectIn,
  RewardOffer,
  ScaleLatest,
  TransparencyDay,
  TransparencySummary,
  User,
  VerifyIn,
  WasteType,
} from './types.ts';

export { ApiError, errorMessage, toApiError };

export type ApiMode = 'demo' | 'live';

const BASE = '/api/v1';

// Baslangic degeri. AuthProvider acilista /health'e bakar: backend ayaktaysa 'live', degilse 'demo'.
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

let onUnauthorized: () => void = () => {};

/** Oturum dustugunde (401) cagrilir; AuthProvider kaydeder. */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

async function liveRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', UNREACHABLE_MESSAGE);
  }
  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) throw toApiError(res.status, data);
  if (data === null) throw new ApiError(res.status, 'INVALID_RESPONSE', 'Sunucudan geçersiz yanıt geldi.');
  return data as T;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const mode = apiMode;
  try {
    return await (mode === 'demo' ? mockRequest<T>(method, path, body) : liveRequest<T>(method, path, body));
  } catch (e) {
    // Mod degistiyse eski moddan gec gelen 401 yeni oturumu dusurmez.
    if (e instanceof ApiError && e.status === 401 && mode === apiMode) onUnauthorized();
    throw e;
  }
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),

  // Sozlesmedeki tipli uclar (contracts/openapi.yaml 0.2.0)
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
  verifyDeposit: (id: string, body: VerifyIn) =>
    request<Deposit>('POST', `/operator/deposits/${encodeURIComponent(id)}/verify`, body),
  rejectDeposit: (id: string, body: RejectIn) =>
    request<Deposit>('POST', `/operator/deposits/${encodeURIComponent(id)}/reject`, body),
  collectionPriority: () => request<CollectionPriority[]>('GET', '/operator/collection-priority'),

  citizenSummary: () => request<CitizenSummary>('GET', '/me/summary'),
  pointTransactions: () => request<PointTransaction[]>('GET', '/rewards/transactions'),

  adminDashboard: () => request<AdminDashboard>('GET', '/admin/dashboard'),
  latestScaleReading: (pointId: string) =>
    request<ScaleLatest>('GET', `/scale/latest?pointId=${encodeURIComponent(pointId)}`),

  // --- 0.2.0 (V5) ---
  transparencyDays: (limit = 30) => request<TransparencyDay[]>('GET', `/transparency/days?limit=${limit}`),
  transparencyDay: (date: string) =>
    request<TransparencyDay>('GET', `/transparency/days/${encodeURIComponent(date)}`),
  transparencySummary: () => request<TransparencySummary>('GET', '/transparency/summary'),
  transparencyStats: () => request<PublicStat[]>('GET', '/transparency/stats'),

  myReceipts: (cursor?: string, limit = 20) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (cursor) params.set('cursor', cursor);
    return request<ReceiptPage>('GET', `/me/receipts?${params.toString()}`);
  },
  receiptById: (eventId: string) =>
    request<Receipt>('GET', `/me/receipts/${encodeURIComponent(eventId)}`),
  eraseMe: (body: EraseIn) => request<void>('POST', '/me/erase', body),
  myLoyalty: () => request<Loyalty>('GET', '/me/loyalty'),
  myLimits: () => request<MyLimits>('GET', '/me/limits'),

  createOrg: (body: OrganizationIn) => request<Organization>('POST', '/orgs', body),
  myOrgs: () => request<Membership[]>('GET', '/orgs/me'),
  createOrgInvite: (orgId: string) =>
    request<OrgInvite>('POST', `/orgs/${encodeURIComponent(orgId)}/invites`),
  joinOrg: (body: OrgJoinIn) => request<Membership>('POST', '/orgs/join', body),
  orgDashboard: (orgId: string) =>
    request<OrgDashboard>('GET', `/orgs/${encodeURIComponent(orgId)}/dashboard`),

  rewardOffers: () => request<RewardOffer[]>('GET', '/rewards/offers'),
  redeemOffer: (offerId: string, body: RedeemIn) =>
    request<Redemption>('POST', `/rewards/offers/${encodeURIComponent(offerId)}/redeem`, body),
  myRedemptions: () => request<Redemption[]>('GET', '/rewards/redemptions'),
};
