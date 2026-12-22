# V4 demo provası (teknik kısım) — 2026-12-20

Yapan: A (Claude, yerleşik tarayıcı). Ortam: backend `a/V2-entegrasyon` f64dde0 (port 3000), frontend `b/T-71-oncelik-rozeti` (Vite 5173, canlı API modu).
Temiz başlangıç: `db:reset` yerine `prisma/seed.ts` (onay gerektirmeyen yol; demo verisi sıfırlandı: 10 VERIFIED, 3 PENDING, 377 puan).

## Akış (`docs/SUNUM.md` canlı demo, 5 adım)

| Adım | Sonuç | Kanıt |
|---|---|---|
| 1. Vatandaş girişi → 3 kg sebze-meyve, Kampüs Yemekhane | BEKLİYOR | `/deposits/me`: PENDING, 3 kg |
| 2. Görevli girişi → 2,8 kg, iyi → DOĞRULA | Doğrulandı | Ekran: "2,8 kg · 33 WP · önlenen emisyon tahmini 1,67 kg CO₂e" (SUNUM.md ile birebir) |
| 3. Vatandaş özeti | Puan 792 → 825 (+33), 67,65 kg, 38,60 kg CO₂e, 54,96 kWh | `/me/summary` |
| 4. Yönetici paneli | 67,65 kg, 38,60 kg CO₂e; DEMO etiketli | `/admin/dashboard`, `includesDemoData: true` |
| 5. Aynı teslimi tekrar doğrulama | 409, puan artmadı | mesaj: "Bu atik teslimi daha once dogrulanmistir." |

Süre: 03:53:52 → 03:54:46, yaklaşık 54 sn (araç gecikmesi dahil). Hedef ≤ 2 dk: geçti.

Ek gözlem: toplama önceliği kartı doğrulamadan sonra kendiliğinden yenilendi (Yemekhane bekleyen 2 → 1).

## Sorunlar (önem sırasıyla)

1. **Düşük:** backend hata mesajları Türkçe karaktersiz (`backend/src/shared/errors.ts`, örn. "daha once dogrulanmistir"). Arayüz mesajı olduğu gibi gösterirse jüri görür. S20 sonrası yalnız kritik hata kuralı nedeniyle düzeltilmedi; karar ekibin.

## Yedekler ve insan işleri (A doğrulayamaz)

- [ ] Ekran kaydı (T-98 video). Gerçek ekran görüntüleri sunuma girdi (`WASTE_guncel.pptx` slayt 07–08); video kaydı yok.
- [ ] Telefon hotspot, şarj, tarayıcıda açık sekmeler.
- [ ] Jüri soruları (`docs/SUNUM.md`) ve `docs/UYGULANABILIRLIK.md` §7 üç kişiye dağıtıldı mı.
- [ ] Söylenmeyecekler listesi tekrar okundu mu.
- [ ] Gerçek prova 1 (S21) ve prova 2 (S23), insanlarla (T-102).
