ADR-0009 (PR #3) "PR-3" A payi: `GET /api/v1/operator/collection-priority`. **Taslak: ADR B ve C onayi ve C'nin engine'i bekleniyor.**

## Ne var
- `backend/src/modules/priority/` (route -> controller -> service -> repository): OPERATOR yalniz kendi aktif noktalari, ADMIN tum aktif noktalar, CITIZEN 403, oturumsuz 401.
- Yalniz PENDING beyan agirligi (`basis: DECLARED_PENDING`); tek `$transaction`, `groupBy` (nokta x tur). VERIFIED/REJECTED girmez, panolar degismez (testli).
- Nokta basina `EngineError` yalitimi: o nokta `UNKNOWN` + `error`, digerleri normal; log yalniz pointId + code. Diger hatalar 500 (gecersiz hesap sonucu dahil).
- Siralama: score azalan (null sonda) -> oldestPendingAt artan -> name.

## Engine bagimliligi (C)
Hesap fonksiyonu disaridan verilir: `createApp({ collectionPriorityCalculator })`. Verilmezse uc kapali (404) - bugun uretimde boyle. C'nin PR-1 (katsayi) ve PR-2 (`calculateCollectionPriority`) birlesince tek satir baglama:
```ts
// server.ts
createApp({ ..., collectionPriorityCalculator: (cap, loads, now) => calculateCollectionPriority(coefficients, cap, loads, now) })
```
Tipler (`modules/priority/types.ts`) ADR'deki engine imzasinin aynisi; C engine'de ayni tipleri disa acinca buradaki kopya kaldirilir.

## Yapilmayan
- `contracts/openapi.yaml` 0.1.0 eki: ADR geregi onaydan once dokunulmadi.
- Gercek engine ile uctan uca deneme ve E-06..E-11 (C'nin PR-2'si).

## Kanit
- `npm run check` 201/201. Testler (21) Sonnet tarafindan kod okunmadan ADR A-10..A-14'ten yazildi; sahte hesapla.
- Codex 1. tur: 1 error (cikis semasi ihlali 422 donuyordu -> 500, mutasyonla dogrulandi) + 2 warning (log testi tam satir: duzeltildi; Codex ortaminda test kosulamadi: bilgi). agy 2. tur: bulgu yok.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
