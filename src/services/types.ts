// contracts/openapi.yaml semalarinin TypeScript karsiligi. Sozlesme degisirse burasi da degisir.

export type Role = 'CITIZEN' | 'OPERATOR' | 'ADMIN';
export type DepositStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type Quality = 'good' | 'normal' | 'low';
export type WeightSource = 'MANUAL' | 'SCALE' | 'SIMULATED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface LoginIn {
  email: string;
  password: string;
}

export interface RegisterIn extends LoginIn {
  name: string;
}

export interface WasteType {
  id: string;
  code: string;
  name: string;
  pointFactor: number;
}

export interface CollectionPoint {
  id: string;
  name: string;
  address?: string;
  capacityKg: number;
}

export interface DepositIn {
  wasteTypeId: string;
  collectionPointId: string;
  declaredWeightKg: number;
}

export interface VerifyIn {
  verifiedWeightKg: number;
  quality: Quality;
  weightSource: WeightSource;
  notes?: string;
}

export interface Deposit {
  id: string;
  wasteType: WasteType;
  collectionPoint: CollectionPoint;
  declaredWeightKg: number;
  verifiedWeightKg?: number | null;
  quality?: Quality | null;
  weightSource?: WeightSource | null;
  status: DepositStatus;
  rejectReason?: string | null;
  points?: number | null;
  co2eAvoidedKg?: number | null;
  energyKwh?: number | null;
  coefficientVersion?: string | null;
  isDemo: boolean;
  createdAt: string;
  verifiedAt?: string | null;
}

export interface Methodology {
  coefficientVersion: string;
  climateSource: string;
  note: string;
}

export interface CitizenSummary {
  pointsBalance: number;
  verifiedKg: number;
  co2eAvoidedKg: number;
  energyKwh: number;
  pendingCount: number;
  methodology: Methodology;
}
