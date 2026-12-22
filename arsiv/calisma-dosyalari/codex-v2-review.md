Salt okunur kod incelemesi. Dosya degistirme, komut olarak yalniz git diff/git show/grep/cat kullan; test kosma.

Repo: C:\Users\omerncr\Desktop\WASTE\_wt\t70 (dal a/T-70-dashboard). Incelenecek: `git diff a/V1-entegrasyon...HEAD -- backend/src` (V2: T-40 dogrulama transaction'i, T-41 vatandas ozeti/puan defteri, T-70 admin dashboard). Sozlesme: contracts/openapi.yaml.

Standart (neye gore):
- error: guvenlik acigi (yetki atlama, baska kullanicinin verisi, kisisel veri sizintisi), cift puan / kayip puan, transaction butunlugu bozulmasi, yanlis toplam (VERIFIED disi kayit toplamlara giriyor), sozlesmeye aykiri yanit, cokme (500) uretilebilen girdi.
- warning: sertlestirme, tutarlilik, kenar durum.
- Zaten bilinen ve rapor edilmesin: ozet uc okumasinin tek transaction olmamasi (ayri dalda duzeltiliyor), units.ts float yarim yuvarlama (ayri dalda), rewards/transactions take 200 kesmesi, quality_multipliers config dogrulamasi (C'nin alani).

Cikti: yalniz bulgu listesi, her biri `[error|warning] dosya:satir - ne - somut basarisizlik senaryosu`. Bulgu yoksa "BULGU YOK".
