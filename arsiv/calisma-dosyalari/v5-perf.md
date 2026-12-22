WASTE backend V5 performans ve olcek optimizasyonu. Calisma klasoru C:\Users\omerncr\Desktop\WASTE\_wt\v5 (dal a/V5-kod). Paket ekleme YOK. Sozlesme (contracts/openapi.yaml) yanit sekilleri degismez (yalniz cursor parametresi eklenebilir, eklersen sozlesmeye yaz). Kok `npm run check` yesil kalmali. Commit/push yok.
Olcum (backend/scripts/load/load-test.ts; PostgreSQL ve SQLite):
- SQLite 100 kademesi: /me/loyalty p50 14 ms, p95 349, p99 1012 ms; digerleri p95 ~90 ms.
- PostgreSQL 1k: p50 166, p95 281, p99 385; 10k: p50 234, p95 353, p99 561; /me/loyalty p99 327-715 ms.
- Girissiz seffaflik uclari IP limitine takiliyor (yuk testinde tek IP).
Hedef: PostgreSQL 10k kademesinde p95 < 150 ms, /me/loyalty p99 < 200 ms; SQLite'ta yazim kilit hatasi yok.
Yap (once olc: her uc icin hangi sorgular kosuyor, Prisma `log: ['query']` ya da sayac ile; bulguyu docs/olcek.md "Optimizasyon" bolumune yaz):
1) /me/loyalty ve sadakat motoru: tum PointTransaction'lari yukleyip FIFO yapmak yerine DB toplamlari (groupBy/aggregate: kazanilan, harcanan, suresi dolan) + yalniz gerekli pencere; sonuc ayni olmali (mevcut testler + yeni esdegerlik testi: eski ve yeni hesap rastgele 200 islemde ayni). Hesap mantigi engine/ icinde kalir.
2) Seffaflik uclari (/transparency/summary, /days, /stats): girissiz ve herkes icin ayni -> surec ici TTL onbellek (summary/days 30 sn, stats 10 dk), yeni gun muhurlenince ya da yeni olay eklenince gecersiz kil; `Cache-Control: public, max-age=30` basligi. N+1 sorgu varsa kaldir.
3) Muhurleme (sealDay) istek yolundan cikar: sunucu acilisinda ve 5 dk'da bir calisan zamanlayici (setInterval, unref; testte kapatilabilir), istek yolu yalniz okur. Davranis ve testler korunur.
4) SQLite: baglantida `PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA synchronous=NORMAL` (yalniz sqlite saglayicisinda). PostgreSQL: DATABASE_URL'e connection_limit / pool_timeout onerisi docs/olcek.md'ye.
5) Cursor sayfalama: /rewards/transactions, /rewards/redemptions, /operator/deposits, /deposits/me icin istege bagli `cursor` + `limit` (varsayilan davranis ayni kalsin; nextCursor alani sozlesmede yoksa yanit sekli degismesin diye `Link`/`X-Next-Cursor` basligi kullan ve sozlesmeye header olarak yaz).
6) Eksik indeksler (docs/olcek.md'de "onerilen" olanlar): Deposit(userId,status) zaten (userId,status,verifiedAt) var mi kontrol; AuditLog(createdAt); RewardOffer(active). Yeni migration.
7) Rate limit: girissiz uclar icin onbellekli yanit limit sayacini da hafifletir; `trust proxy` ayarini TRUST_PROXY ortam degiskenine bagla (varsayilan kapali), docs/olcek.md'ye yaz.
8) Bitince ayni yuk testini SQLite'ta yerel sunucuya koş (PORT 3007, DATABASE_URL file:./v5-perf.db, once `npx prisma migrate deploy` + seed; .env yolu ../../../waste-backend/backend/.env, `--env-file` ile; SCALE_DEVICE_KEY rastgele) ve oncesi/sonrasi tablosunu docs/olcek.md'ye yaz. Sunucuyu PID ile kapat.
Rapor kisa: degisen dosyalar, olcum oncesi/sonrasi, test sayisi.
