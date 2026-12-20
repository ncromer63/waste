# Ölçek ve yük testi (T-118)

Betik: `backend/scripts/load/load-test.ts` (yeni bağımlılık yok; Node 22 `fetch`, `perf_hooks`, `AbortController`).

## Hedefler

| Kademe | Sanal kullanıcı | Eşz. bağlantı (betik) | Süre | Hedef p95 | Hedef hata oranı | Not |
|---|---|---|---|---|---|---|
| 100 | 100 | 50 | 30 sn | < 200 ms | < %1 | Demo ölçeği |
| 1k | 1 000 | ≥100 | 30 sn | < 300 ms | < %1 | Kampüs ölçeği |
| 10k | 10 000 | ≥200 | 30 sn | < 500 ms | < %2 | Yerelde temsili; SQLite sınırına yakın |
| 100k | 100 000 | ≥500 | 10 sn duman | ölçülecek | ölçülecek | **Yerelde temsili**; gerçek hedef PostgreSQL + yatay ölçek |

Sanal kullanıcı sayısı gerçek bağlantıya birebir çevrilmez; istek hızı ve eşzamanlı bağlantıyla temsil edilir. 100k kademesi yerelde yalnız kısa duman testidir, kapasite kanıtı değildir.

## Senaryolar

1. Girişsiz: `GET /transparency/summary`, `GET /transparency/days`, `GET /transparency/stats` (kamu istatistikleri; sözleşme 0.2.0).
2. Girişli: `POST /auth/login` (seed'deki demo e-postalar, parola `DEMO_PASSWORD`), ardından `GET /me/loyalty`, `GET /me/receipts`, `GET /rewards/offers`.

İstekler yaklaşık %50 / %50 dağılır. Giriş rate limit'ine takılmamak için her demo hesap bir kez giriş yapar, oturumlar sanal kullanıcılar arasında paylaşılır. Parola ve cookie loga yazılmaz.

## SQLite sınırları

- Tek yazıcı: aynı anda yalnız bir yazma transaction'ı; WAL modunda okumalar yazmayı beklemez ama yazmalar sıralanır.
- Testteki uçlar okuma ağırlıklı olduğundan SQLite 100–1k kademesinde yeterli beklenir; doğrulama/harcama (yazma) yükünde `SQLITE_BUSY` ve gecikme artışı beklenir.
- Tek dosya, tek makine: yatay ölçek yok, replikasyon yok.

## PostgreSQL geçiş planı (T-117)

1. Prisma `provider` değişimi ve migration'ın PostgreSQL'de yeniden üretilmesi (ADR ile).
2. Bağlantı havuzu (Prisma `connection_limit`, gerekirse PgBouncer).
3. Seed ve testlerin PostgreSQL'de koşturulması; tutar alanları zaten tamsayı gram/Wh.
4. Okuma replikası ve birden çok API örneği (stateless; oturum cookie imzalı).
5. Aynı betikle 10k/100k kademelerinin yeniden ölçülmesi.

## İndeks ve cursor sayfalama

- `/me/receipts` cursor sayfalıdır: `OFFSET` yerine `(createdAt, id)` üzerinden devam; büyük tabloda sabit maliyet.
- Gerekli indeksler: defter olayları `(userId, createdAt, id)`, teslimler `(userId, createdAt)`, `(status, pointId)`, gün özeti `date` benzersiz.
- Şeffaflık özetleri kapanmış günler için önceden hesaplanır (mühürlü gün); istek başına toplama yapılmaz.

## Rate limit etkisi

- 429 yanıtları hata oranından **ayrı** raporlanır (`rateLimitedRate`, `statusCounts["429"]`).
- Tek IP'den yüksek eşzamanlılık rate limit'e takılır; bu durumda ölçülen RPS sunucu kapasitesi değil limit davranışıdır. Kapasite ölçümü için test ortamında limit yükseltilmeli ve bu raporda belirtilmelidir.

## Sonuç tablosu

| Kademe | Tarih | İstek | RPS | p50 ms | p95 ms | p99 ms | Hata % | 429 % | Not |
|---|---|---|---|---|---|---|---|---|---|
| 100 | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | |
| 1k | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | |
| 10k | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | yerelde temsili |
| 100k | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | olculecek | yerelde temsili, 10 sn duman |

## Nasıl koşulur

```powershell
cd backend; npm run dev   # ayri terminal, PORT=3005
$env:DEMO_PASSWORD = "<demo parolasi>"
node --import tsx backend/scripts/load/load-test.ts --base http://127.0.0.1:3005/api/v1 --users 100 --duration 30 --concurrency 50 --out load-100.json
node --import tsx backend/scripts/load/load-test.ts --base http://127.0.0.1:3005/api/v1 --users 1000 --duration 30 --concurrency 100 --out load-1k.json
node --import tsx backend/scripts/load/load-test.ts --base http://127.0.0.1:3005/api/v1 --users 10000 --duration 30 --concurrency 200 --out load-10k.json
node --import tsx backend/scripts/load/load-test.ts --base http://127.0.0.1:3005/api/v1 --users 100000 --concurrency 500 --out load-100k.json
```

Çıktı: JSON özet stdout'a ve `--out` dosyasına (istek sayısı, RPS, p50/p95/p99, durum koduna göre sayım, hata oranı, 429 oranı, uç bazında kırılım).

## PostgreSQL profili (T-117)

SQLite tek yazar için yeterlidir; çok örnekli ölçek için PostgreSQL profili hazırdır (kök `docker-compose.yml`, `postgres:17-alpine`, ana makinede port 5433).

### Ayağa kaldırma

```powershell
$env:POSTGRES_PASSWORD = "<yerel parola>"   # .env veya ortam degiskeni; depoya yazilmaz
docker compose up -d
docker compose ps   # healthy beklenir
$env:DATABASE_URL = "postgresql://waste:<parola>@localhost:5433/waste"
node backend/scripts/db/make-postgres-schema.mjs
cd backend
npx prisma db push --schema prisma/postgres/schema.prisma --skip-generate
```

- `make-postgres-schema.mjs`, `schema.prisma` içindeki provider'ı `postgresql` yapıp `backend/prisma/postgres/schema.prisma` dosyasına yazar. Üretilen dosya elle değiştirilmez; `.gitignore`'a eklenmesi önerilir (şu an ignore edilmiyor).
- Kullanıcı ve veritabanı adı `POSTGRES_USER` / `POSTGRES_DB` ile değişir (varsayılan `waste`). Parolanın varsayılanı yoktur; tanımsızsa compose hata verir.
- `npx prisma migrate deploy` bu profilde KULLANILMAZ: `prisma/migrations` SQLite SQL'i ve `provider = "sqlite"` kilidi içerir. PostgreSQL için ya `db push` kullanılır ya da `prisma migrate dev --schema prisma/postgres/schema.prisma` ile ayrı bir migration dizini üretilir (karar bekliyor).
- Uygulamayı çalıştırmak için `prisma generate --schema prisma/postgres/schema.prisma` gerekir (istemci SQLite için üretilmiş olandan ayrıdır); bu adım henüz denenmedi.

### İndeksler (schema.prisma'dan)

| Model | Durum | İndeks |
|---|---|---|
| LedgerEvent | mevcut | `(day)`; `seq` PK, `eventId`, `hash` unique |
| PointTransaction | mevcut | `(userId, createdAt)`; `ledgerSeq`, `idempotencyKey` unique |
| Deposit | mevcut | `(userId, createdAt)`, `(pointId, status)`, `(status, verifiedAt)` |
| Redemption | mevcut | `unique(userId, idempotencyKey)`, `(userId, createdAt)` |
| ScaleReading | mevcut | `unique(pointId, eventId)`, `(pointId, receivedAt)` |
| Session | mevcut | `(userId)` |
| AuditLog | mevcut | `(entityType, entityId)` |
| Membership / OrgInvite | mevcut | `(orgId)` |
| Deposit | onerilen | `(userId, status)` (kullanici bazli VERIFIED toplamlari) |
| AuditLog | onerilen | `(createdAt)` (zaman aralığı sorguları) |
| RewardOffer | onerilen | aktiflik/sıra alanı üzerinde, liste büyürse |

Not: "önerilen" satırları yük ölçümüyle (`EXPLAIN`) doğrulanmadı.

### Cursor sayfalama durumu

| Uç | Durum |
|---|---|
| `GET /me/receipts` | VAR: `cursor` (ledgerSeq, azalan) + `limit`, `limit+1` ile sonraki sayfa tespiti |
| `GET /deposits/me` | YOK: yalnız `limit` (createdAt, id azalan) |
| `GET /operator/deposits` | YOK: sabit 200 kayıt |
| `GET /rewards/transactions` | YOK: sabit 200 kayıt |
| `GET /rewards/redemptions` | YOK: sabit 200 kayıt |
| `GET /transparency/days` | YOK: `findDailyRootsDesc(limit)` yalnız limit |
