// Sozlesmedeki uclar. Ekranlar yollari degil bu fonksiyonlari kullanir.
import { api } from './api.ts';
import type {
  CitizenSummary,
  CollectionPoint,
  Deposit,
  DepositIn,
  LoginIn,
  RegisterIn,
  User,
  VerifyIn,
  WasteType,
} from './types.ts';

export const getMe = () => api.get<User>('/auth/me');
export const login = (input: LoginIn) => api.post<User>('/auth/login', input);
export const register = (input: RegisterIn) => api.post<User>('/auth/register', input);
export const logout = () => api.post<void>('/auth/logout');

export const getWasteTypes = () => api.get<WasteType[]>('/waste-types');
export const getCollectionPoints = () => api.get<CollectionPoint[]>('/collection-points');

export const createDeposit = (input: DepositIn) => api.post<Deposit>('/deposits', input);
export const getMyDeposits = () => api.get<Deposit[]>('/deposits/me?limit=100');
export const getMySummary = () => api.get<CitizenSummary>('/me/summary');

export const getPendingDeposits = () => api.get<Deposit[]>('/operator/deposits?status=PENDING');
export const verifyDeposit = (id: string, input: VerifyIn) =>
  api.post<Deposit>(`/operator/deposits/${encodeURIComponent(id)}/verify`, input);
export const rejectDeposit = (id: string, reason: string) =>
  api.post<Deposit>(`/operator/deposits/${encodeURIComponent(id)}/reject`, { reason });
