// V5 canli duman: node tsx ile _wt/v5 kokunden calisir. Arg: BASE (orn http://127.0.0.1:3005/api/v1)
import { merkleRoot, merkleProof } from 'C:/Users/omerncr/Desktop/WASTE/_wt/v5/backend/src/modules/ledger/merkle.ts';
import { buildMerkleTree, verifyReceipt } from 'C:/Users/omerncr/Desktop/WASTE/_wt/v5fe/src/services/ledgerVerify.ts';

const BASE = process.argv[2] ?? 'http://127.0.0.1:3005/api/v1';
const PASS = process.env.DEMO_PASSWORD ?? '';
let fails = 0;
const ok = (name: string, cond: boolean, extra = '') => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}${extra ? ' | ' + extra : ''}`);
  if (!cond) fails++;
};

async function req(method: string, path: string, body?: unknown, cookie?: string) {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: r.status, json, setCookie: r.headers.get('set-cookie') ?? '' };
}
async function login(email: string, password: string) {
  const r = await req('POST', '/auth/login', { email, password });
  return r.setCookie.split(';')[0];
}

async function main() {
  // 0) BE ve FE Merkle tanimi ayni mi (1..7 yaprak)
  const { createHash } = await import('node:crypto');
  for (let n = 1; n <= 7; n++) {
    const hs = Array.from({ length: n }, (_, i) => createHash('sha256').update('x' + i).digest('hex'));
    const fe = await buildMerkleTree(hs);
    const beRoot = merkleRoot(hs);
    const proofsSame = hs.every((_, i) => JSON.stringify(merkleProof(hs, i)) === JSON.stringify(fe.proofs[i]));
    ok(`merkle BE=FE n=${n}`, beRoot === fe.root && proofsSame);
  }

  // 1) Girissiz seffaflik
  const sum = await req('GET', '/transparency/summary');
  ok('summary 200', sum.status === 200, JSON.stringify(sum.json));
  const days = await req('GET', '/transparency/days');
  ok('days 200', days.status === 200, `adet ${Array.isArray(days.json) ? days.json.length : '?'}`);
  const stats = await req('GET', '/transparency/stats');
  ok('stats TUIK 4 kayit', stats.status === 200 && stats.json.length === 4);
  ok('girissiz yanitta e-posta yok', !JSON.stringify([sum.json, days.json]).includes('@'));

  // 2) Vatandas: sadakat + makbuz
  const cit = await login('vatandas@demo.waste', PASS);
  ok('vatandas giris', !!cit);
  const loy = await req('GET', '/me/loyalty', undefined, cit);
  ok('loyalty 200', loy.status === 200, JSON.stringify(loy.json));
  const recs = await req('GET', '/me/receipts?limit=5', undefined, cit);
  ok('receipts 200', recs.status === 200 && recs.json.items.length > 0, `ilk ${recs.json?.items?.[0]?.eventId}`);
  const evId = recs.json.items[0].eventId;
  const rec = await req('GET', `/me/receipts/${evId}`, undefined, cit);
  ok('receipt 200', rec.status === 200);
  ok('canonical kisisiz', !/@|vatandas|userId|depositId/i.test(rec.json.canonical), rec.json.canonical);
  const v = await verifyReceipt(rec.json, rec.json.merkleRoot);
  ok('FE verifyReceipt zincir', v.chainOk === true, JSON.stringify(v));

  // 3) Gorevli baskasinin makbuzunu goremez
  const op = await login('gorevli@demo.waste', PASS);
  const recOther = await req('GET', `/me/receipts/${evId}`, undefined, op);
  ok('baskasinin makbuzu 404', recOther.status === 404, String(recOther.status));

  // 4) Odul: teklif, harcama, tekrar, devre disi
  const offers = await req('GET', '/rewards/offers', undefined, cit);
  ok('offers 3', offers.status === 200 && offers.json.length === 3);
  const en = offers.json.find((o: any) => o.enabled);
  const dis = offers.json.find((o: any) => o.type === 'UTILITY_BILL');
  ok('tum teklifler etkin (V5 partner kuponu)', offers.json.every((o: any) => o.enabled) && !!dis);
  const key = 'smoke-' + Date.now();
  const r1 = await req('POST', `/rewards/offers/${en.id}/redeem`, { idempotencyKey: key }, cit);
  ok('redeem 201', r1.status === 201, JSON.stringify(r1.json));
  const r2 = await req('POST', `/rewards/offers/${en.id}/redeem`, { idempotencyKey: key }, cit);
  ok('ayni anahtar 200 ayni id', r2.status === 200 && r2.json.id === r1.json.id);
  const r3 = await req('POST', `/rewards/offers/${dis.id}/redeem`, { idempotencyKey: key + 'x' }, cit);
  ok('dogal gaz abone nosuz 422', r3.status === 422, String(r3.status));
  const r4 = await req('POST', `/rewards/offers/${dis.id}/redeem`, { idempotencyKey: key }, cit);
  ok('ayni anahtar farkli teklif 409', r4.status === 409, String(r4.status));
  const loy2 = await req('GET', '/me/loyalty', undefined, cit);
  ok('bakiye dustu', loy2.json.balance === loy.json.balance - en.pointCost, `${loy.json.balance} -> ${loy2.json.balance}`);

  // 5) Kurum: davet + yeni kullanici katilir
  const mine = await req('GET', '/orgs/me', undefined, cit);
  ok('orgs/me ORG_ADMIN', mine.json?.[0]?.role === 'ORG_ADMIN');
  const orgId = mine.json[0].organization.id;
  const inv = await req('POST', `/orgs/${orgId}/invites`, undefined, cit);
  ok('davet 201', inv.status === 201 && typeof inv.json.code === 'string');
  const email = `smoke${Date.now()}@example.test`;
  const reg = await req('POST', '/auth/register', { name: 'Duman Deneme', email, password: 'Smoke-Pass-1234' });
  ok('kayit', reg.status === 201 || reg.status === 200, String(reg.status));
  const nu = reg.setCookie ? reg.setCookie.split(';')[0] : await login(email, 'Smoke-Pass-1234');
  const inviteMember = await req('POST', `/orgs/${orgId}/invites`, undefined, nu);
  ok('uye olmayan davet uretemez 403', inviteMember.status === 403, String(inviteMember.status));
  const dashNo = await req('GET', `/orgs/${orgId}/dashboard`, undefined, nu);
  ok('uye olmayan panel 403', dashNo.status === 403);
  const j1 = await req('POST', '/orgs/join', { code: inv.json.code }, nu);
  ok('katil 200', j1.status === 200, String(j1.status));
  const j2 = await req('POST', '/orgs/join', { code: inv.json.code }, nu);
  ok('ikinci katilma 409', j2.status === 409);
  const bad = await req('POST', '/orgs/join', { code: 'ZZZZZZZZZZ' }, nu);
  ok('gecersiz kod 404', bad.status === 404);
  const dash = await req('GET', `/orgs/${orgId}/dashboard`, undefined, nu);
  ok('panel 200, e-posta yok', dash.status === 200 && !JSON.stringify(dash.json).includes('@'), JSON.stringify(dash.json).slice(0, 200));

  // 6) Erase
  const e0 = await req('POST', '/me/erase', {}, nu);
  ok('erase onaysiz 422', e0.status === 422);
  const e1 = await req('POST', '/me/erase', { confirm: 'SIL' }, nu);
  ok('erase 204', e1.status === 204);
  const me = await req('GET', '/auth/me', undefined, nu);
  ok('eski cookie 401', me.status === 401);
  const relog = await req('POST', '/auth/login', { email, password: 'Smoke-Pass-1234' });
  ok('silinen hesapla giris olmaz', relog.status === 401, String(relog.status));
  const dash2 = await req('GET', `/orgs/${orgId}/dashboard`, undefined, cit);
  ok('kurumdan dustu', dash2.json.memberCount === dash.json.memberCount - 1, `${dash.json.memberCount} -> ${dash2.json.memberCount}`);

  console.log(fails === 0 ? 'SONUC: tum adimlar gecti' : `SONUC: ${fails} adim basarisiz`);
  process.exit(fails === 0 ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(2); });
