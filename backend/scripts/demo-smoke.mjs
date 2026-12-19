// Demo provasi (T-90, T-102) icin calisan sunucuya karsi tek duman betigi.
// Node 22 yerlesik fetch kullanir, harici bagimlilik yoktur.
// Parola, cerez ve SCALE_DEVICE_KEY hicbir kosulda yazdirilmaz.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_BASE_URL = 'http://127.0.0.1:3000/api/v1';
const trimmedBaseUrl = process.env.BASE_URL?.trim() ?? '';
const BASE_URL = (trimmedBaseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
const SESSION_COOKIE_NAME = 'waste_session';
const REQUEST_TIMEOUT_MS = 10000;
const DECLARED_WEIGHT_KG = 3;
const VERIFIED_WEIGHT_KG = 2.8;
const MAX_PENDING_DEPOSITS = 20;
const WEIGHT_EPSILON = 1e-6;

function loadDemoPassword() {
  if (process.env.DEMO_PASSWORD && process.env.DEMO_PASSWORD.length > 0) {
    return process.env.DEMO_PASSWORD;
  }
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const seedPath = path.resolve(scriptDir, '..', 'prisma', 'seed.ts');
  const seedSource = readFileSync(seedPath, 'utf8');
  const match = /DEMO_PASSWORD\s*=\s*['"]([^'"]+)['"]/.exec(seedSource);
  if (!match?.[1]) {
    throw new Error('DEMO_PASSWORD ortam degiskeni veya backend/prisma/seed.ts icinde bulunamadi.');
  }
  return match[1];
}

function extractSessionCookie(headers) {
  let sessionCookie = null;
  if (typeof headers.getSetCookie === 'function') {
    for (const rawCookie of headers.getSetCookie()) {
      const pair = rawCookie.split(';', 1)[0]?.trim() ?? '';
      const eqIndex = pair.indexOf('=');
      if (eqIndex === -1) continue;
      const name = pair.slice(0, eqIndex).trim();
      if (name !== SESSION_COOKIE_NAME) continue;
      const value = pair.slice(eqIndex + 1).trim();
      sessionCookie = value.length > 0 && !/\s/.test(value) ? `${SESSION_COOKIE_NAME}=${value}` : null;
    }
    return sessionCookie;
  }

  const combined = headers.get('set-cookie') ?? '';
  const pattern = /(?:^|,\s*)waste_session=([^;,]*)/g;
  for (const match of combined.matchAll(pattern)) {
    const value = (match[1] ?? '').trim();
    sessionCookie = value.length > 0 && !/\s/.test(value) ? `${SESSION_COOKIE_NAME}=${value}` : null;
  }
  return sessionCookie;
}

async function request(method, endpoint, { cookie, headers, body } = {}) {
  const reqHeaders = { ...headers };
  if (cookie) reqHeaders.cookie = cookie;
  if (body !== undefined) reqHeaders['content-type'] = 'application/json';
  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const text = await res.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }
    return { status: res.status, headers: res.headers, data, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ag hatasi';
    return { status: 0, headers: new Headers(), data: null, error: message };
  }
}

async function login(email, password) {
  const res = await request('POST', '/auth/login', { body: { email, password } });
  const cookie = res.status === 200 ? extractSessionCookie(res.headers) : null;
  return { status: res.status, cookie };
}

function isPositiveFinite(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isWeightMatch(actual, expected) {
  return typeof actual === 'number' && Number.isFinite(actual) && Math.abs(actual - expected) < WEIGHT_EPSILON;
}

function formatNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? Number(value.toFixed(4)) : String(value);
}

async function runScaleChecks(scaleDeviceKey, pointId, operatorCookie, citizenCookie, record) {
  if (!scaleDeviceKey) {
    console.log('ATLANDI  tarti (SCALE_DEVICE_KEY tanimli degil)');
    return;
  }

  const eventId = `demo-smoke-${Date.now()}`;
  const wrongKey = scaleDeviceKey === 'x'.repeat(40) ? 'y'.repeat(40) : 'x'.repeat(40);
  const validBody = pointId ? { pointId, weightKg: VERIFIED_WEIGHT_KG, eventId } : null;

  const noKeyRes = validBody
    ? await request('POST', '/scale/readings', { body: validBody })
    : { status: 0 };
  record('tarti anahtarsiz 401', noKeyRes.status === 401, `status=${noKeyRes.status}`);

  const wrongKeyRes = validBody
    ? await request('POST', '/scale/readings', {
        headers: { 'X-Device-Key': wrongKey },
        body: validBody,
      })
    : { status: 0 };
  record('tarti yanlis anahtar 401', wrongKeyRes.status === 401, `status=${wrongKeyRes.status}`);

  const invalidBodyRes = await request('POST', '/scale/readings', {
    headers: { 'X-Device-Key': scaleDeviceKey },
    body: { pointId: 'x', weightKg: 999 },
  });
  record('tarti gecersiz govde 422', invalidBodyRes.status === 422, `status=${invalidBodyRes.status}`);

  if (!validBody) {
    record('tarti dogru okuma 201', false, 'toplama noktasi bulunamadi');
    record('tarti ayni eventId 201', false, 'toplama noktasi bulunamadi');
    record('tarti gorevli /scale/latest 200', false, 'toplama noktasi bulunamadi');
    record('tarti vatandas /scale/latest 403', false, 'toplama noktasi bulunamadi');
    return;
  }

  const okRes = await request('POST', '/scale/readings', {
    headers: { 'X-Device-Key': scaleDeviceKey },
    body: validBody,
  });
  const okPassed = okRes.status === 201 && okRes.data?.eventId === eventId;
  record('tarti dogru okuma 201', okPassed, `status=${okRes.status}`);

  const dupRes = await request('POST', '/scale/readings', {
    headers: { 'X-Device-Key': scaleDeviceKey },
    body: { pointId, weightKg: 9, eventId },
  });
  const dupPassed =
    dupRes.status === 201 &&
    dupRes.data?.eventId === eventId &&
    isWeightMatch(dupRes.data?.weightKg, VERIFIED_WEIGHT_KG);
  record(
    'tarti ayni eventId 201',
    dupPassed,
    `status=${dupRes.status}, weightKg=${formatNumber(dupRes.data?.weightKg)}`,
  );

  const latestQuery = `/scale/latest?pointId=${encodeURIComponent(pointId)}`;
  const opLatestRes = operatorCookie
    ? await request('GET', latestQuery, { cookie: operatorCookie })
    : { status: 0, data: null };
  const receivedAtValid =
    typeof opLatestRes.data?.receivedAt === 'string' && opLatestRes.data.receivedAt.trim().length > 0;
  const opLatestOk =
    opLatestRes.status === 200 &&
    isWeightMatch(opLatestRes.data?.weightKg, VERIFIED_WEIGHT_KG) &&
    receivedAtValid;
  record(
    'tarti gorevli /scale/latest 200',
    opLatestOk,
    `status=${opLatestRes.status}, weightKg=${formatNumber(opLatestRes.data?.weightKg)}, receivedAt=${receivedAtValid ? opLatestRes.data.receivedAt : 'yok'}`,
  );

  const citLatestRes = citizenCookie
    ? await request('GET', latestQuery, { cookie: citizenCookie })
    : { status: 0 };
  record('tarti vatandas /scale/latest 403', citLatestRes.status === 403, `status=${citLatestRes.status}`);
}

async function main() {
  const password = loadDemoPassword();
  const scaleDeviceKey = process.env.SCALE_DEVICE_KEY?.trim() ?? '';

  let passed = 0;
  let total = 0;

  function record(label, ok, detail = '') {
    total += 1;
    if (ok) passed += 1;
    const tag = ok ? 'GECTI' : 'KALDI';
    const suffix = detail ? ` (${detail})` : '';
    console.log(`${tag}  ${label}${suffix}`);
  }

  console.log(`WASTE demo duman testi -> ${BASE_URL}`);

  // 1. Saglik kontrolu
  const healthRes = await request('GET', '/health');
  const healthOk = healthRes.status === 200 && healthRes.data?.status === 'ok';
  record(
    'health 200',
    healthOk,
    healthRes.error ? `sunucuya erisilemedi: ${healthRes.error}` : `status=${healthRes.status}`,
  );
  if (healthRes.status === 0) {
    console.log(`${passed}/${total} GECTI`);
    process.exitCode = 1;
    return;
  }

  // 2. Uc rol giris
  const citLogin = await login('vatandas@demo.waste', password);
  const opLogin = await login('gorevli@demo.waste', password);
  const admLogin = await login('yonetici@demo.waste', password);
  const allLoggedIn =
    citLogin.status === 200 &&
    Boolean(citLogin.cookie) &&
    opLogin.status === 200 &&
    Boolean(opLogin.cookie) &&
    admLogin.status === 200 &&
    Boolean(admLogin.cookie);
  record(
    'uc rol giris 200',
    allLoggedIn,
    `vatandas=${citLogin.status} gorevli=${opLogin.status} yonetici=${admLogin.status}`,
  );

  const citizenCookie = citLogin.cookie;
  const operatorCookie = opLogin.cookie;
  const adminCookie = admLogin.cookie;

  // 3. Anonim erisim engeli
  const anonRes = await request('GET', '/waste-types');
  record('anonim /waste-types 401', anonRes.status === 401, `status=${anonRes.status}`);

  // Dogrulama oncesi baslangic degerleri ve kataloglar
  const summaryBeforeRes = citizenCookie
    ? await request('GET', '/me/summary', { cookie: citizenCookie })
    : { status: 0, data: null };
  const dashBeforeRes = adminCookie
    ? await request('GET', '/admin/dashboard', { cookie: adminCookie })
    : { status: 0, data: null };

  const catalogCookie = citizenCookie ?? operatorCookie;
  const typesRes = catalogCookie
    ? await request('GET', '/waste-types', { cookie: catalogCookie })
    : { status: 0, data: null };
  const pointsRes = catalogCookie
    ? await request('GET', '/collection-points', { cookie: catalogCookie })
    : { status: 0, data: null };

  const wasteTypes = Array.isArray(typesRes.data) ? typesRes.data : [];
  const collectionPoints = Array.isArray(pointsRes.data) ? pointsRes.data : [];
  const selectedType = wasteTypes.find((t) => t?.code === 'COFFEE') ?? wasteTypes[0] ?? null;
  const selectedPoint = collectionPoints[0] ?? null;

  // 4. Teslim olusturma
  let depositId = null;
  if (!operatorCookie) {
    console.log('ATLANDI  teslim 201 PENDING (gorevli oturumu yok; PENDING biriktirmemek icin atlandi)');
  } else if (citizenCookie && selectedType?.id && selectedPoint?.id) {
    const depRes = await request('POST', '/deposits', {
      cookie: citizenCookie,
      body: {
        wasteTypeId: selectedType.id,
        collectionPointId: selectedPoint.id,
        declaredWeightKg: DECLARED_WEIGHT_KG,
      },
    });
    const depOk =
      depRes.status === 201 &&
      depRes.data?.status === 'PENDING' &&
      typeof depRes.data?.id === 'string' &&
      depRes.data.id.trim().length > 0;
    if (depOk) depositId = depRes.data.id;
    record('teslim 201 PENDING', depOk, `status=${depRes.status}, durum=${depRes.data?.status ?? 'yok'}`);
  } else {
    record('teslim 201 PENDING', false, 'vatandas oturumu veya katalog verisi eksik');
  }

  // 5. Gorevli dogrulamasi ve hesap alanlari
  let verified = null;
  if (operatorCookie && depositId) {
    const verRes = await request('POST', `/operator/deposits/${encodeURIComponent(depositId)}/verify`, {
      cookie: operatorCookie,
      body: {
        verifiedWeightKg: VERIFIED_WEIGHT_KG,
        quality: 'good',
        weightSource: 'MANUAL',
      },
    });
    const d = verRes.data;
    const verOk =
      verRes.status === 200 &&
      d?.status === 'VERIFIED' &&
      isWeightMatch(d?.verifiedWeightKg, VERIFIED_WEIGHT_KG) &&
      isPositiveFinite(d?.points) &&
      isPositiveFinite(d?.co2eAvoidedKg) &&
      isPositiveFinite(d?.energyKwh) &&
      typeof d?.coefficientVersion === 'string' &&
      d.coefficientVersion.trim().length > 0;
    if (verOk) verified = d;
    record(
      'dogrulama 200 VERIFIED',
      verOk,
      `status=${verRes.status}, kg=${formatNumber(d?.verifiedWeightKg)}, puan=${d?.points ?? 'yok'}, co2e=${formatNumber(d?.co2eAvoidedKg)}, kWh=${formatNumber(d?.energyKwh)}, surum=${d?.coefficientVersion ?? 'yok'}`,
    );
  } else {
    record('dogrulama 200 VERIFIED', false, 'gorevli oturumu veya teslim kimligi yok');
  }

  // 6. Ikinci dogrulama engeli (409)
  if (operatorCookie && depositId) {
    const dupVerRes = await request('POST', `/operator/deposits/${encodeURIComponent(depositId)}/verify`, {
      cookie: operatorCookie,
      body: {
        verifiedWeightKg: VERIFIED_WEIGHT_KG,
        quality: 'good',
        weightSource: 'MANUAL',
      },
    });
    record('ikinci dogrulama 409', dupVerRes.status === 409, `status=${dupVerRes.status}`);
  } else {
    record('ikinci dogrulama 409', false, 'gorevli oturumu veya teslim kimligi yok');
  }

  // 7. Vatandas /me/summary puan farki
  const summaryAfterRes = citizenCookie
    ? await request('GET', '/me/summary', { cookie: citizenCookie })
    : { status: 0, data: null };
  const summaryBefore = summaryBeforeRes.data;
  const summaryAfter = summaryAfterRes.data;
  const pointsDiff =
    typeof summaryAfter?.pointsBalance === 'number' && typeof summaryBefore?.pointsBalance === 'number'
      ? summaryAfter.pointsBalance - summaryBefore.pointsBalance
      : null;
  const summaryOk =
    summaryBeforeRes.status === 200 &&
    summaryAfterRes.status === 200 &&
    verified !== null &&
    pointsDiff === verified.points;
  record(
    'vatandas /me/summary puan farki',
    summaryOk,
    `once=${summaryBefore?.pointsBalance ?? 'yok'}, sonra=${summaryAfter?.pointsBalance ?? 'yok'}, fark=${pointsDiff ?? 'yok'}, beklenen=${verified?.points ?? 'yok'}`,
  );

  // 8. Puan defteri ilk kayit EARN
  const txRes = citizenCookie
    ? await request('GET', '/rewards/transactions', { cookie: citizenCookie })
    : { status: 0, data: null };
  const firstTx = Array.isArray(txRes.data) ? (txRes.data[0] ?? null) : null;
  const txOk =
    txRes.status === 200 &&
    verified !== null &&
    depositId !== null &&
    firstTx !== null &&
    typeof firstTx === 'object' &&
    firstTx.type === 'EARN' &&
    firstTx.depositId === depositId &&
    firstTx.amount === verified.points;
  record(
    '/rewards/transactions ilk kayit EARN',
    txOk,
    `status=${txRes.status}, type=${firstTx?.type ?? 'yok'}, amount=${firstTx?.amount ?? 'yok'}, beklenen=${verified?.points ?? 'yok'}`,
  );

  // 9. Yonetici /admin/dashboard kg farki
  const dashAfterRes = adminCookie
    ? await request('GET', '/admin/dashboard', { cookie: adminCookie })
    : { status: 0, data: null };
  const dashBefore = dashBeforeRes.data;
  const dashAfter = dashAfterRes.data;
  const kgDiff =
    typeof dashAfter?.verifiedKg === 'number' && typeof dashBefore?.verifiedKg === 'number'
      ? dashAfter.verifiedKg - dashBefore.verifiedKg
      : null;
  const dashOk =
    dashBeforeRes.status === 200 &&
    dashAfterRes.status === 200 &&
    verified !== null &&
    isWeightMatch(kgDiff, VERIFIED_WEIGHT_KG);
  record(
    '/admin/dashboard kg farki',
    dashOk,
    `once=${formatNumber(dashBefore?.verifiedKg)}, sonra=${formatNumber(dashAfter?.verifiedKg)}, fark=${formatNumber(kgDiff)}, beklenen=${VERIFIED_WEIGHT_KG}`,
  );

  // 10. Vatandas /admin/dashboard yetkisiz (403)
  const citDashRes = citizenCookie
    ? await request('GET', '/admin/dashboard', { cookie: citizenCookie })
    : { status: 0 };
  record('vatandas /admin/dashboard 403', citDashRes.status === 403, `status=${citDashRes.status}`);

  // 11. Vatandas PENDING sayisi teslim tavaninin altinda
  const mineRes = citizenCookie
    ? await request('GET', '/deposits/me?status=PENDING&limit=100', { cookie: citizenCookie })
    : { status: 0, data: null };
  const mineIsArray = mineRes.status === 200 && Array.isArray(mineRes.data);
  const listPending = mineIsArray
    ? mineRes.data.filter((item) => item?.status === 'PENDING').length
    : null;
  const summaryPending =
    summaryAfterRes.status === 200 &&
    typeof summaryAfter?.pendingCount === 'number' &&
    Number.isFinite(summaryAfter.pendingCount)
      ? summaryAfter.pendingCount
      : null;
  const pendingCount =
    listPending !== null
      ? summaryPending !== null
        ? Math.max(listPending, summaryPending)
        : listPending
      : null;
  const pendingOk = mineIsArray && pendingCount !== null && pendingCount < MAX_PENDING_DEPOSITS;
  const pendingDetail =
    mineRes.status !== 200
      ? `status=${mineRes.status}`
      : !Array.isArray(mineRes.data)
        ? 'status=200, dizi degil'
        : `PENDING=${pendingCount} / tavan ${MAX_PENDING_DEPOSITS}`;
  record('vatandas PENDING sayisi < 20', pendingOk, pendingDetail);

  // 12. Tarti (P1, SCALE_DEVICE_KEY tanimliysa)
  await runScaleChecks(scaleDeviceKey, selectedPoint?.id ?? null, operatorCookie, citizenCookie, record);

  // 13. Toplama onceligi (P1, engine bagliysa 200, degilse 404)
  if (!operatorCookie) {
    record('gorevli /operator/collection-priority', false, 'gorevli oturumu yok');
  } else {
    const priorityRes = await request('GET', '/operator/collection-priority', { cookie: operatorCookie });
    if (priorityRes.status === 404) {
      console.log('KAPALI (engine yok)  /operator/collection-priority (404)');
    } else if (priorityRes.status === 200) {
      const validList =
        Array.isArray(priorityRes.data) &&
        priorityRes.data.every(
          (item) => item !== null && typeof item === 'object' && item.basis === 'DECLARED_PENDING',
        );
      record(
        'gorevli /operator/collection-priority',
        validList,
        Array.isArray(priorityRes.data)
          ? `status=200, oge=${priorityRes.data.length}`
          : 'status=200, dizi degil',
      );
    } else {
      record('gorevli /operator/collection-priority', false, `status=${priorityRes.status}`);
    }
  }

  console.log(`${passed}/${total} GECTI`);
  if (passed < total) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  const message = err instanceof Error ? err.message : 'Bilinmeyen hata';
  console.error(`KALDI  beklenmeyen hata (${message})`);
  process.exitCode = 1;
});
