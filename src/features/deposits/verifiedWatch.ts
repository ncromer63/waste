import type { Deposit, DepositStatus } from '../../services/types.ts';

/** Kullanici basina son gorulen durumlar. Yalniz bellekte; sayfa yenilenince sifirlanir. */
const seen = new Map<string, Map<string, DepositStatus>>();

/** Onceden bekleyen, simdi dogrulanmis teslimler. Ilk gorulen kayitlar yeni sayilmaz. */
export function newlyVerified(previous: ReadonlyMap<string, DepositStatus>, deposits: Deposit[]): Deposit[] {
  return deposits.filter((d) => d.status === 'VERIFIED' && previous.get(d.id) === 'PENDING');
}

export function trackVerified(userKey: string, deposits: Deposit[]): Deposit[] {
  const previous = seen.get(userKey) ?? new Map<string, DepositStatus>();
  const fresh = newlyVerified(previous, deposits);
  // Bellekteki eski liste dogrulanmis kaydi 'bekliyor'a cevirmesin; yoksa ayni teslim iki kez kutlanir.
  seen.set(
    userKey,
    new Map(deposits.map((d) => [d.id, previous.get(d.id) === 'VERIFIED' ? 'VERIFIED' : d.status])),
  );
  return fresh;
}
