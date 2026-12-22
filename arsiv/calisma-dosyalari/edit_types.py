import re
p='src/services/types.ts'
s=open(p,encoding='utf-8').read()
s=s.replace("""  notes?: string;
}

export interface RejectIn""","""  notes?: string;
  /** 8 kg ustu teslimde zorunlu (en az 10 karakter); REVIEW_NOTE_REQUIRED. */
  reviewNote?: string;
}

export interface RejectIn""")
s=s.replace("""  isDemo: boolean;
  createdAt: string;
  verifiedAt?: string | null;
}
""","""  /** Puan verilen kg (kotuye kullanim siniri sonrasi); sunucudan gelir. */
  pointedKg?: number | null;
  /** true: sinir nedeniyle puan eksik verildi ya da hic verilmedi. */
  capped?: boolean;
  isDemo: boolean;
  createdAt: string;
  verifiedAt?: string | null;
}
""")
s=s.replace("""export interface RedeemIn {
  idempotencyKey: string;
}
""","""export interface RedeemIn {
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
""")
s=s.replace("""  code: string;
  createdAt: string;
  eventId: string;
}""","""  code: string;
  voucher?: Voucher | null;
  createdAt: string;
  eventId: string;
}""")
open(p,'w',encoding='utf-8').write(s)
p='src/services/api.ts'
s=open(p,encoding='utf-8').read()
s=s.replace("  Membership,\n","  Membership,\n  MyLimits,\n",1)
s=s.replace("  myLoyalty: () => request<Loyalty>('GET', '/me/loyalty'),","  myLoyalty: () => request<Loyalty>('GET', '/me/loyalty'),\n  myLimits: () => request<MyLimits>('GET', '/me/limits'),")
open(p,'w',encoding='utf-8').write(s)
