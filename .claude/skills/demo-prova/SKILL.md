---
name: demo-prova
description: WASTE jüri sunumu ve canlı demo provası öncesinde (V4 ve teslim) kontrol listesi, süre ve yedek planları doğrulamak için kullan.
---

# Demo provası

1. Temiz başlangıç: `npm run db:reset` → `npm run db:seed` → backend ve frontend açık.
2. `MIMARI.md` §3 demo akışını adım adım yap; her adımın süresini not et. Toplam ≤ 2 dakika.
3. Her adımda kontrol:
   - Vatandaş ana sayfasında önlenen CO₂e en büyük sayı ve "tahmini potansiyel" etiketi görünüyor.
   - Doğrulama sonrası puan bir kez artıyor; tekrar doğrulama "daha önce doğrulanmıştır" diyor.
   - Yönetici paneli toplamları doğru; DEMO verisi etiketli.
4. Yedekler hazır mı: ekran kaydı (T-98), telefon hotspot, şarj, tarayıcıda açık sekmeler.
5. `docs/SUNUM.md` jüri soruları ve `docs/UYGULANABILIRLIK.md` §7 cevapları üç kişiye de dağıtıldı mı?
6. Sunumda söylenmeyecekler listesi (`docs/SUNUM.md`) tekrar okundu mu?

Rapor: adım süreleri, sorunlar (önem sıralı), yedeklerin durumu. Bulgular `uat/reports/` altına.
