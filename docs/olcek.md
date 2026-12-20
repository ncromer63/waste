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

## Optimizasyon (V5 performans turu)

Ölçüm: `backend/scripts/load/count-queries.ts` (`PRISMA_QUERY_COUNT=1`, uç başına ortalama Prisma sorgusu; BEGIN/COMMIT ve oturum sorguları dahil).

| Uç | Önce sorgu/istek | Yapılan |
|---|---|---|
| `GET /me/loyalty` | 6 (tüm PointTransaction + `$transaction`) | `$transaction` kaldırıldı; ≤100 satırda tek sorgu, üstünde pencere + DB toplamı |
| `GET /transparency/summary`, `/days` | 3 (her istekte gün muhürleme taraması) | süreç içi 30 sn önbellek + arka plan muhürleme: önbellek isabetinde 0 sorgu |
| `GET /transparency/stats` | 0 (her istekte dosya okuma) | 10 dk önbellek |

1. **Sadakat (`engine/loyalty.engine.ts`)**: FIFO ve 12 ay dolum mantığı motorda kalır. `planLoyaltyWindow` hangi satırların sonucu etkileyebileceğini hesaplar: (a) en eski harcamadan beri ölü kazançlar sorgudan çıkar, (b) son harcamadan sonraki ve dolum sınırından uzak kazançlar `aggregate` ile toplanır (`settled`), (c) harcamanın dokunabildiği ve sınıra yakın (±7 gün, ay sonu kırpması payı) kazançlar tek tek okunur. Sonuç tam okumayla birebir aynıdır: `tests/loyalty-window.test.ts` rastgele 200 işlemde, ay sonu/artık gün durumlarında eski hesapla karşılaştırır.
2. **Şeffaflık önbelleği**: girişsiz uçlar herkes için aynıdır; `TtlCache` (summary/days 30 sn, stats 10 dk), olay eklenince veya gün muhürlenince gecersiz olur (`getLedgerGeneration`). Önbellek isabeti rate limit'ten ÖNCE yanıtlanır (sayaç tüketmez); yanıtlara `Cache-Control: public, max-age=30` (stats için 600) eklendi.
3. **Muhürleme**: `server.ts` `startSealScheduler` çalıştırır (açılışta ve 5 dk'da bir, `unref`, ust uste binmez) ve `sealOnRequest: false` verir; istek yolu yalnız okur. `createApp` varsayılanı `true` (testler eski davranışı korur).
4. **SQLite**: `configureDatabase` açılışta `journal_mode=WAL`, `busy_timeout=5000`, `synchronous=NORMAL` uygular (yalnız `file:` URL'lerinde).
5. **Cursor sayfalama**: `/rewards/transactions`, `/rewards/redemptions`, `/operator/deposits`, `/deposits/me` için isteğe bağlı `cursor` + `limit`; gövde değişmez, sonraki sayfa imleci `X-Next-Cursor` başlığındadır (sözleşmede tanımlı). Varsayılan davranış aynı (200 / 20 kayıt).
6. **İndeksler** (`20261220081000_v5_perf_indexes`): `AuditLog(createdAt)`, `RewardOffer(enabled, pointCost)`, `Deposit(status, createdAt)`. `Deposit(userId, status)` için mevcut `(userId, status, verifiedAt)` önek olarak yeterli.
7. **Rate limit**: `TRUST_PROXY` (varsayılan kapalı; `true` = 1 atlama, sayı = atlama sayısı, ya da CIDR listesi). Yalnızca ters vekil gerçekten istemci başlığını ezip yeniden yazıyorsa açın; aksi halde `X-Forwarded-For` taklidiyle limit atlatılır.

### PostgreSQL bağlantı havuzu önerisi

`DATABASE_URL` sonuna `?connection_limit=10&pool_timeout=20` (örnek başına; toplam = örnek sayısı × `connection_limit`, PostgreSQL `max_connections` altında kalmalı; PgBouncer arkasında `&pgbouncer=true`). Yük testiyle ayarlanmalı; doğrulanmadı.

### Ölçüm (SQLite, yerel, 100 kademe, 15 sn, aynı makine/aynı tohum)

| Uç | Önce p50/p95/p99 ms | Sonra p50/p95/p99 ms |
|---|---|---|
| `/me/loyalty` | 76 / 694 / 1784 | 39 / 55 / 61 |
| `/me/receipts` | 57 / 130 / 216 | 39 / 55 / 61 |
| `/rewards/offers` | 58 / 137 / 220 | 39 / 56 / 62 |
| `/transparency/*` | %98 429 (IP limiti) | %100 200 (önbellek) |
| RPS | 855 | 1812 |

Notlar: yalnızca 3 demo hesap, tek makine; yazma kilidi hatası (SQLITE_BUSY) bu salt-okuma senaryosunda ölçülmedi. PostgreSQL 10k hedefleri (p95 < 150 ms, loyalty p99 < 200 ms) bu turda PostgreSQL'de yeniden ölçülmedi.
