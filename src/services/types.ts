// OpenAPI 3.1.0 sozlesmesiyle (contracts/openapi.yaml) birebir uyumlu tipler.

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

export interface RegisterIn {
  name: string;
  email: string;
  password: string;
}

export interface LoginIn {
  email: string;
  password: string;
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

export interface RejectIn {
  reason: string;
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

export interface PointTransaction {
  id: string;
  depositId: string;
  amount: number;
  type: 'EARN' | 'REVERSAL';
  createdAt: string;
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

export interface WasteTypeBreakdown {
  code: string;
  name: string;
  verifiedKg: number;
}

export interface AdminDashboard {
  verifiedKg: number;
  co2eAvoidedKg: number;
  energyKwh: number;
  userCount: number;
  pendingCount: number;
  byWasteType: WasteTypeBreakdown[];
  includesDemoData: boolean;
  methodology: Methodology;
}

export interface ScaleLatest {
  weightKg: number;
  receivedAt: string;
}

export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'UNKNOWN';
export type PriorityLevelReason = 'SCORE' | 'FULL' | 'WAIT_CAP';

export interface CollectionPriorityComponents {
  fill: number;
  wait: number;
  energy: number;
}

export interface CollectionPriorityError {
  code: string;
  message: string;
}

export interface CollectionPriority {
  pointId: string;
  name: string;
  score: number | null;
  level: PriorityLevel;
  levelReason: PriorityLevelReason | null;
  pendingCount: number;
  pendingDeclaredKg: number;
  oldestPendingAt: string | null;
  components: CollectionPriorityComponents | null;
  includesDemoData: boolean;
  coefficientVersion: string;
  basis: 'DECLARED_PENDING';
  error: CollectionPriorityError | null;
}
