// OpenAPI 3.1.0 sozlesmesiyle (contracts/openapi.yaml 0.2.0) birebir uyumlu tipler.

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
  /** 8 kg ustu teslimde zorunlu (en az 10 karakter); REVIEW_NOTE_REQUIRED. */
  reviewNote?: string;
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
  /** Puan verilen kg (kotuye kullanim siniri sonrasi); sunucudan gelir. */
  pointedKg?: number | null;
  /** true: sinir nedeniyle puan eksik verildi ya da hic verilmedi. */
  capped?: boolean;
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

// --- 0.2.0 (V5) ---

export type LedgerEventType = 'EARN' | 'REDEEM' | 'EXPIRE' | 'ADJUST';

export interface TransparencyDay {
  date: string;
  suppressed: boolean;
  eventCount: number | null;
  verifiedKg: number | null;
  co2eAvoidedKg: number | null;
  energyKwh: number | null;
  pointsEarned: number | null;
  pointsRedeemed: number | null;
  merkleRoot: string | null;
  lastSeq: number | null;
  lastHash: string | null;
  publishedAt: string | null;
  includesDemoData: boolean;
  coefficientVersion: string;
}

export interface TransparencySummary {
  suppressed: boolean;
  days: number;
  eventCount: number | null;
  verifiedKg: number | null;
  co2eAvoidedKg: number | null;
  energyKwh: number | null;
  lastSeq: number | null;
  lastHash: string | null;
  includesDemoData: boolean;
  coefficientVersion: string;
}

export interface PublicStat {
  key: string;
  label: string;
  value: number;
  unit: string;
  year: number;
  source: string;
  sourceUrl: string;
  retrievedAt: string;
  license: string;
}

export interface ReceiptSummary {
  eventId: string;
  seq: number;
  type: LedgerEventType;
  points: number;
  createdAt: string;
  day: string;
  closed: boolean;
}

export interface ReceiptPage {
  items: ReceiptSummary[];
  nextCursor: string | null;
}

export interface ProofStep {
  position: 'L' | 'R';
  hash: string;
}

export interface Receipt {
  eventId: string;
  seq: number;
  type: LedgerEventType;
  canonical: string;
  commitment: string;
  hash: string;
  prevHash: string;
  day: string;
  merkleRoot: string | null;
  proof: ProofStep[] | null;
}

export type LoyaltyLevel = 'FIDAN' | 'FILIZ' | 'AGAC' | 'ORMAN';

export interface Loyalty {
  balance: number;
  level: LoyaltyLevel;
  nextLevel: 'FILIZ' | 'AGAC' | 'ORMAN' | null;
  nextLevelKg: number | null;
  verifiedKg: number;
  expiringPoints: number;
  expiringAt: string | null;
  coefficientVersion: string;
}

export type OrganizationType = 'KAMPUS' | 'BELEDIYE' | 'ISLETME' | 'OKUL' | 'APARTMAN';
export type OrgRole = 'ORG_ADMIN' | 'MEMBER';

export interface OrganizationIn {
  name: string;
  type: OrganizationType;
}

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  createdAt: string;
}

export interface Membership {
  organization: Organization;
  role: OrgRole;
  joinedAt: string;
}

export interface OrgInvite {
  code: string;
  expiresAt: string;
}

export interface OrgJoinIn {
  code: string;
}

export interface OrgLeaderboardEntry {
  alias: string;
  verifiedKg: number;
}

export interface OrgDashboard {
  organization: Organization;
  memberCount: number;
  verifiedKg: number;
  co2eAvoidedKg: number;
  energyKwh: number;
  points: number;
  leaderboard: OrgLeaderboardEntry[];
  includesDemoData: boolean;
  coefficientVersion: string;
}

export type RewardType = 'DISCOUNT_CODE' | 'GIFT_CARD' | 'UTILITY_BILL';

export interface RewardOffer {
  id: string;
  partnerName: string;
  title: string;
  description: string;
  type: RewardType;
  pointCost: number;
  stock: number;
  validUntil: string;
  enabled: boolean;
  disabledReason?: string | null;
}

export interface RedeemIn {
  idempotencyKey: string;
  /** UTILITY_BILL icin zorunlu abone/tesisat no (6-20 rakam). */
  subscriberRef?: string;
}

export interface Voucher {
  code: string;
  faceValueTry: number;
  expiresAt: string;
  subscriberMask?: string | null;
}

export interface LimitWindow {
  usedKg: number;
  maxKg: number;
}

export interface MyLimits {
  day: LimitWindow & { deposits: number; maxDeposits: number };
  week: LimitWindow;
  month: LimitWindow;
  coefficientVersion: string;
}

export interface Redemption {
  id: string;
  offer: RewardOffer;
  pointCost: number;
  code: string;
  voucher?: Voucher | null;
  createdAt: string;
  eventId: string;
}

export interface EraseIn {
  confirm: 'SIL';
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
