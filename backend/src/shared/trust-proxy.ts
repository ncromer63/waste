/**
 * TRUST_PROXY ortam degiskenini Express `trust proxy` ayarina cevirir. Varsayilan KAPALI:
 * X-Forwarded-For'a kendiliginden guvenmek rate limit'i atlatmaya izin verir.
 *   bos / "false" / "0"  -> kapali
 *   "true"                -> 1 (tek ters vekil atlamasi; sinirsiz `true` kullanilmaz)
 *   "2"                   -> N atlama
 *   "loopback, 10.0.0.0/8" -> adres/CIDR listesi
 */
export function parseTrustProxy(raw: string | undefined): boolean | number | string {
  const value = raw?.trim() ?? '';
  if (value === '' || value === 'false' || value === '0') return false;
  if (value === 'true') return 1;
  if (/^\d+$/.test(value)) return Number(value);
  return value;
}
