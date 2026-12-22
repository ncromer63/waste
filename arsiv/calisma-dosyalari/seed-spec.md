# Seed spec (T-61, T-90, N-5 seed guvenlik) - backend/prisma/seed.ts

Tek dosya: backend/prisma/seed.ts. Baska dosyaya dokunma. Mevcut desen: upsert, tekrar calistirilinca cift kayit yok.

## 1) Guvenlik (N-5 error)
- `process.env.NODE_ENV === 'production'` ise seed hicbir sey yazmadan hata firlatir: "Seed uretimde calismaz."
- Kullanici upsert'unun `update` dali `passwordHash`'i de yazar (onceden ayni e-postayla kayit olan biri seed sonrasi rol kazanip kendi parolasini koruyamaz).
- Gorevli ve yonetici parolasi: `process.env.SEED_STAFF_PASSWORD` (trim, en az 12 karakter) varsa o, yoksa mevcut DEMO_PASSWORD. Vatandas her zaman DEMO_PASSWORD. DEMO_PASSWORD sabiti AYNI adla ve ayni bicimde kalir (`const DEMO_PASSWORD = '...'` - duman betigi regex ile okur).
- Konsol ciktisinda SEED_STAFF_PASSWORD asla yazilmaz; verilmisse "gorevli/yonetici parolasi: SEED_STAFF_PASSWORD (yazdirilmadi)" yazilir.

## 2) T-61 demo gecmisi: son 7 gunde dogrulanmis teslimler
- Vatandas `vatandas@demo.waste` icin 10 VERIFIED teslim, sabit kimliklerle `demo-dep-v01` .. `demo-dep-v10` (upsert where id).
- Gunler: simdi - (1..7 gun) yayilmis (bazi gunlerde 2 teslim), saat 09:00-18:00 arasi sabit; `createdAt` = o an, `verifiedAt` = createdAt + 20 dk.
- Turler ve noktalar iki seed noktasina ve aktif tum atik turlerine dagitilir; agirliklar 1.2 - 6.5 kg arasi sabit liste (ornek: 2.4, 3.1, 1.8, 4.2, 2.9, 5.0, 1.2, 3.7, 6.5, 2.2), kalite sirayla good/normal/good/low/normal...
- Hesap GERCEK akisla ayni: `const kg = gToKg(kgToG(weight))`; `estimateDeposit(coefficients, typeCode, kg, quality)` (../src/engine/index.ts); yazilan alanlar: declaredWeightG = kgToG(weight) (beyan = dogrulanan), verifiedWeightG = kgToG(weight), quality, weightSource 'SIMULATED', status 'VERIFIED', points, co2eAvoidedG = kgToG(co2eAvoidedKg), methaneL = m3ToL(methaneM3), energyWh = kwhToWh(energyKwh), coefficientVersion, verifiedById = gorevli id, isDemo true. Birimler ../src/shared/units.ts.
- Her biri icin PointTransaction upsert: where idempotencyKey `deposit:<id>:earn`, data {userId, depositId, amount: points, type 'EARN', createdAt: verifiedAt}.
- Tekrar calistirmada ayni kayitlar guncellenir (tarihler yeniden simdiye gore), sayi artmaz.

## 3) T-90 toplama onceligi demosu: eski tarihli PENDING demo teslimleri
- Sabit kimlikler `demo-dep-p01` .. `demo-dep-p03`, vatandasin, status PENDING, isDemo true, weightSource null, diger hesap alanlari null.
- p01 + p02: 'point-kafeterya' (80 kg), FRUIT_VEG 50 kg (simdi - 30 saat) ve COFFEE 30 kg (simdi - 6 saat) -> kap dolu (FULL, HIGH).
- p03: 'point-kampus-yemekhane' (200 kg), FRUIT_VEG 3 kg (simdi - 50 saat) -> bekleme tavani (WAIT_CAP, MEDIUM).
- Tur kodu yoksa (katsayi dosyasinda FRUIT_VEG/COFFEE yoksa) ilk aktif ture dus.

## 4) Cikti
Sonda tek satir ozet: kac demo VERIFIED / PENDING / EARN kaydi, toplam demo puan. Hata yolu mevcut (exitCode 1).
Yorumlar Turkce ASCII. TypeScript strict, noUncheckedIndexedAccess.
