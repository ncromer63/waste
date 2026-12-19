---
name: katsayi-inceleme
description: WASTE'te config/coefficients.json içinde bir emisyon, enerji veya puan katsayısı eklenirken ya da değiştirilirken kaynak, birim ve çift sayım kontrolü için kullan.
---

# Katsayı inceleme

Her katsayı değişikliğinde kontrol et:

1. **Kaynak:** Resmi veya hakemli kaynak URL'si `source_url` içinde mi? Sayı kaynakta gerçekten var mı (sayfayı aç, tabloyu bul)? Bulunamazsa değeri yazma veya `note` içine "doğrulanmadı" ekle.
2. **Birim:** MTCO₂E / short ton, kg, m³, kWh. Dönüşüm doğru mu? (1 short ton = 907,18474 kg)
3. **Yöntem ve coğrafya:** Hangi senaryo (depolama vs biyogaz/kompost)? Hangi ülke? Türkiye için değilse arayüzde ve sunumda söylenir.
4. **Örnek hesap:** 100 kg için sonucu elle hesapla ve `engine.test.ts` beklenen değeriyle karşılaştır.
5. **Çift sayım:** Aynı kilogram için iki ayrı fayda (ör. hem kompost hem biyogaz) yazılmıyor mu?
6. **Sürüm:** `version` alanı artırıldı mı? Eski kayıtlar eski sürüm değerini koruyor mu?
7. **Dil:** Sonuç "tahmini potansiyel"; "karbon kredisi" değil (`docs/UYGULANABILIRLIK.md`).

Rapor: katsayı, eski → yeni, kaynak (sayfa/tablo), örnek hesap, sınırlamalar.
