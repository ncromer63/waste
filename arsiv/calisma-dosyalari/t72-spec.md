# T-72 davranis tanimi (sozlesme: contracts/openapi.yaml /scale/readings, /scale/latest)

## POST /api/v1/scale/readings  (ESP32 tarti, oturum degil cihaz anahtari)
- Baslik `X-Device-Key` zorunlu. Sunucu anahtari: `createApp({ scaleDeviceKey })` secenegi; verilmezse `process.env.SCALE_DEVICE_KEY`.
- Sunucu anahtari tanimli degil ya da bos ise: her istek 401 UNAUTHORIZED (kapali basarisizlik).
- Baslik yok / yanlis: 401 `{ error: { code: 'UNAUTHORIZED', message } }`. Karsilastirma sabit zamanli (iki tarafin SHA-256 ozeti + crypto.timingSafeEqual). Anahtar hicbir yerde loglanmaz.
- Govde (Zod, strict, fazla alan reddedilir): `pointId` string 1..64, `weightKg` sayi, sonlu, >0, <=50, `eventId` string 1..100.
- Gecersiz govde: 400 VALIDATION_ERROR (mevcut dogrulama hatasi deseni neyse o).
- `pointId` bilinmiyor ya da nokta aktif degil: 422 VALIDATION_ERROR.
- Agirlik DB'de tamsayi gram (`kgToG`). Kayit: ScaleReading { id cuid, pointId -> CollectionPoint, weightG Int, eventId String @unique, receivedAt DateTime @default(now()) }, index (pointId, receivedAt).
- Ayni `eventId` ikinci kez: yeni kayit olusmaz, ilk kayit degismez, yine 201 doner (cihaz yeniden denerse idempotent). Eszamanli P2002 de 201'e cevrilir.
- 201 yaniti: `{ id, pointId, weightKg, eventId, receivedAt }` (receivedAt ISO string).
- Bu uca IP basina hiz limiti: 15 dk'da 600 istek (express-rate-limit, mevcut ipLimiter deseni varsa onu kullan), asilirsa 429 RATE_LIMITED.

## GET /api/v1/scale/latest?pointId=...  (OPERATOR)
- requireAuth + requireRole('OPERATOR'). Oturumsuz 401, CITIZEN/ADMIN 403.
- `pointId` yok/bos: 400 VALIDATION_ERROR.
- Gorevli yalniz kendi noktasini (CollectionPoint.operatorId = kullanici) gorur; baska nokta, bilinmeyen nokta ya da hic okuma yok: 404 NOT_FOUND (var/yok sizdirmamak icin ayni yanit).
- 200: `{ weightKg, receivedAt }` en yeni receivedAt (esitse en yeni id). Baska alan yok.
