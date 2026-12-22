# T-71 A payi (PR-3) arayuz sozlesmesi - yazan ve test eden ikisi de buna uyar

Kaynak: ADR-0009 (ayni klasorde adr0009.md), bolumler "Uc (A)", "Onerilen sozlesme eki", A-10..A-14.
Engine fonksiyonu (C, PR-2) HENUZ YOK. Bu yuzden hesap disaridan verilir (bagimlilik enjeksiyonu). backend/src/engine/, config/, contracts/, backend/prisma/ DOKUNULMAZ.

## Dosyalar (yalniz bunlar)
- backend/src/modules/priority/types.ts
- backend/src/modules/priority/repository.ts, service.ts, controller.ts, routes.ts, schemas.ts
- backend/src/app.ts (tek ekleme)
- backend/tests/collection-priority.test.ts (yalniz test ajani)

## types.ts (ADR engine imzasinin aynisi; coefficients cagiran tarafta bagli)
```ts
export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type PriorityLevelReason = 'SCORE' | 'FULL' | 'WAIT_CAP';
export interface PendingTypeLoad { wasteTypeCode: string; declaredWeightG: number; oldestCreatedAt: Date }
export interface PriorityResult {
  score: number; level: PriorityLevel; levelReason: PriorityLevelReason;
  components: { fill: number; wait: number; energy: number };
  coefficientVersion: string;
}
/** C'nin engine'i gelince: (cap, loads, now) => calculateCollectionPriority(coefficients, cap, loads, now) */
export type CollectionPriorityCalculator = (capacityKg: number, loads: PendingTypeLoad[], now: Date) => PriorityResult;
```

## routes.ts
`export function createPriorityRouter(options: { calculate?: CollectionPriorityCalculator; now?: () => Date } = {}): Router`
- calculate yoksa bos Router doner (uc yok, mevcut 404). Bugun uretimde boyle.
- `GET /operator/collection-priority`, `requireRole('OPERATOR', 'ADMIN')` (oturumsuz 401, CITIZEN 403; mevcut middleware, backend/src/middleware/auth.ts).
- now verilmezse `() => new Date()`.

## app.ts
AppOptions'a `collectionPriorityCalculator?: CollectionPriorityCalculator; clock?: () => Date` eklenir; `api.use(createPriorityRouter({ calculate: options.collectionPriorityCalculator, now: options.clock }))`. Yol on eki: `/api/v1`.

## Yanit: 200, JSON dizi. Her oge TAM OLARAK su alanlar
| alan | tip |
|---|---|
| pointId | string |
| name | string (CollectionPoint.name) |
| score | integer veya null |
| level | 'HIGH' / 'MEDIUM' / 'LOW' / 'UNKNOWN' |
| levelReason | 'SCORE' / 'FULL' / 'WAIT_CAP' veya null |
| pendingCount | integer (o noktadaki PENDING teslim sayisi) |
| pendingDeclaredKg | number = gToKg(toplam gram); 0.1 + 0.2 kg teslim -> tam 0.3 |
| oldestPendingAt | ISO-8601 string veya null |
| components | {fill, wait, energy} her biri 1 ondaliga yuvarlanmis (33.333 -> 33.3) veya null |
| includesDemoData | boolean: o noktada isDemo=true PENDING teslim var |
| coefficientVersion | string: hesap sonucundaki; UNKNOWN satirda loadCoefficients().version |
| basis | sabit 'DECLARED_PENDING' |
| error | {code, message} veya null |

Ornek:
```json
[{"pointId":"p1","name":"Yemekhane","score":46,"level":"MEDIUM","levelReason":"SCORE","pendingCount":2,"pendingDeclaredKg":60,"oldestPendingAt":"2026-12-19T08:00:00.000Z","components":{"fill":60,"wait":25,"energy":50.8},"includesDemoData":false,"coefficientVersion":"2026-12-19.2","basis":"DECLARED_PENDING","error":null},
 {"pointId":"p2","name":"Bozuk","score":null,"level":"UNKNOWN","levelReason":null,"pendingCount":1,"pendingDeclaredKg":3,"oldestPendingAt":"2026-12-19T10:00:00.000Z","components":null,"includesDemoData":false,"coefficientVersion":"2026-12-19.1","basis":"DECLARED_PENDING","error":{"code":"INVALID_CAPACITY","message":"..."}}]
```

## Kurallar
- Kapsam: OPERATOR yalniz `operatorId = user.id` ve `active = true` noktalar; ADMIN tum aktif noktalar. Noktasi olmayan gorevli 200 [].
- Yalniz PENDING teslimler girdi olur (VERIFIED/REJECTED girmez). PENDING'i olmayan aktif nokta da listede: calculate(capacityKg, [], now) cagrilir; oldestPendingAt null, pendingCount 0, pendingDeclaredKg 0.
- loads: nokta x atik turu basina tek kayit {wasteTypeCode: WasteType.code, declaredWeightG: o turdeki PENDING toplam gram, oldestCreatedAt: o turdeki en eski createdAt}.
- calculate her nokta icin bir kez cagrilir, now = options.now().
- Sira: score azalan (null sonda) -> oldestPendingAt artan (null sonda) -> name artan.
- Hata yalitimi: calculate EngineError (backend/src/engine/types.ts, `new EngineError(code, message)`) firlatirsa o nokta: level 'UNKNOWN', score/components/levelReason null, error {code: err.code, message: err.message}; digerleri normal. console.error ile yalniz pointId ve code. EngineError disi hata yukari gider (500).
- Okuma tek prisma.$transaction icinde (admin/repository.ts deseni), deposit.groupBy ile; bellekte satir satir toplama yok.
- Yan etki yok; /admin/dashboard ve /me/summary sonuclari degismez.
