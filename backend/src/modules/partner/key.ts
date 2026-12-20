import { hkdfSync } from 'node:crypto';

/**
 * Yerel demo icin partner basina ayri anahtar: HKDF-SHA256(PARTNER_DEMO_KEY, info=partnerId).
 * Bir partnerin anahtari digerinin kuponunu dogrulayamaz. Anahtar loga yazilmaz.
 */
export function derivePartnerKey(demoKey: string, partnerId: string): string {
  return Buffer.from(hkdfSync('sha256', demoKey, Buffer.alloc(0), partnerId, 32)).toString('hex');
}
