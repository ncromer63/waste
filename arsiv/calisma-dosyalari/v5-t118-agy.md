KOMUT CALISTIRMA (npm, node, git calistirma; yalniz dosya yaz). WASTE backend, T-118 yuk testi betigi. YALNIZ su yeni dosyalari yaz: backend/scripts/load/load-test.ts ve docs/olcek.md. Baska dosyaya dokunma. YENI BAGIMLILIK YOK: yalniz Node 22 yerlesik fetch, perf_hooks, AbortController.

Betik: `node --import tsx backend/scripts/load/load-test.ts --base http://127.0.0.1:3005/api/v1 --users 100 --duration 30 --concurrency 50`
- Sozlesme: contracts/openapi.yaml (0.2.0). Senaryolar: (1) girissiz GET /transparency/summary ve /transparency/days, /public/stats (yol adlarini sozlesmeden al); (2) giris yapmis kullanici akisi: POST /auth/login (DEMO_PASSWORD ortam degiskeninden, seed'deki demo e-postalari backend/prisma/seed.ts'den oku), GET /me/loyalty, GET /me/receipts, GET /rewards/offers.
- Kademeler --users ile 100 / 1000 / 10000 / 100000 sanal kullanici temsili: gercek kullanici sayisi yerine istek hizi ve esz. baglanti olarak olcekle; 100k icin yerelde yalniz kisa (10 sn) duman, raporda "yerelde temsili" de.
- Olcum: istek sayisi, RPS, p50/p95/p99 gecikme, hata orani (durum koduna gore, 429 ayri), JSON ozet stdout'a ve --out dosyasina.
- Parola/cookie loga yazilmaz.
docs/olcek.md: 100/1k/10k/100k hedefleri, SQLite sinirlari (tek yazici), PostgreSQL gecis plani (T-117), indeks ve cursor sayfalama, rate limit etkisi, sonuc tablosu (bos satirlar "olculecek" diye), nasil kosulur.
Bitince dosyalari listele.
