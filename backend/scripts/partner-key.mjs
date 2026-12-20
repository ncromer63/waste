// Yalniz yerel demo: bir partnerin X-Partner-Key degerini PARTNER_DEMO_KEY'den turetip stdout'a yazar.
// Kullanim: PARTNER_DEMO_KEY=... node scripts/partner-key.mjs partner-demo-market
import { derivePartnerKey } from '../src/modules/partner/key.ts';

const partnerId = process.argv[2];
const demoKey = process.env.PARTNER_DEMO_KEY?.trim();
if (!partnerId || !demoKey) {
  console.error('Kullanim: PARTNER_DEMO_KEY=<anahtar> node scripts/partner-key.mjs <partnerId>');
  process.exit(2);
}
process.stdout.write(`${derivePartnerKey(demoKey, partnerId)}\n`);
