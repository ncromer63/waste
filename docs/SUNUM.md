# SUNUM.md — Sunum ve demo planı

Sahip: C. Temel: mevcut `WASTE_Growtogether_Final/WASTE.pptx` ve `WASTE_Konusmaci_Notlari.md` (14 slayt). Bu dosya onları değiştirmez; iklim temasına göre **eklenecekleri** ve demo senaryosunu tanımlar.

## Mevcut sunuma eklenecekler

| Slayt | Değişiklik |
|---|---|
| 06 — Çözüm | Bir cümle ekle: "Her doğrulanmış kilogram için önlenen emisyonu hesaplıyoruz." |
| 07 — Çalışan ürün | Gerçek ekran görüntüleri (vatandaş ana sayfası, teslim, görevli). Ana sayfada CO₂e sayısı görünmeli. |
| 08 — WASTE Engine | Gerçek yönetici paneli görüntüsü; puan, CO₂e, enerji formülleri tek satır |
| **Yeni: İklim etkisi** (08'den sonra) | Çöp sahası metan üretir → biyogaz yolu → EPA WARM v16: 0,50 − (−0,04) = 0,54 t CO₂e/short ton → **0,60 kg CO₂e/kg**. "Tahmini potansiyel, ABD ortalaması" notu. |
| 11 — 24 saatlik geliştirme | Yarışma sonunda gerçekten tamamlananlarla güncelle (TASKS.md'den) |
| 10 — Uygulanabilirlik | "WASTE atığı taşımaz ve işlemez; lisanslı belediye ve tesislerle çalışır" cümlesi; Sıfır Atık Yönetmeliği yükümlülüğü = müşteri ihtiyacı (`docs/UYGULANABILIRLIK.md`) |
| 09 — Ticarileşme | Gelir modeli: sıfır atık yükümlüsü kurumlara abonelik; vatandaş ücretsiz. Hipotez olduğu söylenir |
| 13 — Başarı ölçütleri | "Önlenen kg CO₂e (tahmini)" ölçütünü ekle |

## Canlı demo (2 dakika)

1. Vatandaş girişi → "3 kg sebze-meyve, Kampüs Yemekhane" teslimi → BEKLİYOR.
2. Görevli girişi → tartım 2,8 kg, kalite iyi → DOĞRULA.
3. Vatandaş ana sayfası: puan, kg, **önlenen CO₂e** ve kWh arttı.
4. Yönetici paneli: toplamlar ve tür dağılımı güncellendi.
5. Aynı teslimi tekrar doğrulama denemesi → "Bu atık teslimi daha önce doğrulanmıştır." Puan artmadı.

Rakamlar (2,8 kg için, sebze-meyve Kt 10, iyi 1,2): puan floor(2,8 × 10 × 1,2) = **33 WP**; CO₂e ≈ **1,67 kg**. Enerji, sebze-meyve türünün TS/VS/BMP değerine göre değişir; provada ekrandaki değer not edilir.

## Yedek planlar

- Wi-Fi yoksa: her şey dizüstünde yerel; telefonla gösterilecekse hotspot.
- Demo çökerse: T-92 ekran kaydı.
- Tartı çalışmazsa: manuel giriş (zaten V1 varsayılanı).

## Olası jüri soruları

| Soru | Cevap |
|---|---|
| 0,60 nereden geliyor? | EPA WARM v16, gıda atığı: düzenli depolama +0,50, kuru anaerobik çürütme −0,04 t CO₂e/short ton. AD seçenekleri içinde en temkinlisi. ABD ortalaması; Türkiye saha katsayısı değil. |
| Bu gerçek azaltım mı? | Hayır, tahmini potansiyel. Tesise teslim ve işleme doğrulanmadığı için gerçekleşmiş azaltım iddia etmiyoruz. |
| Enerji değerleri gerçek mi? | Teorik brüt kimyasal enerji; elektrik değil, tesis kayıpları hariç. Katsayılar örnek, kaynakla doğrulanacak. |
| Puan israfı teşvik etmez mi? | Puan sadece doğrulanmış, kaçınılmaz organik atığa verilir; yenilebilir gıda bağış ve azaltım önceliğindedir. Günlük sınır pilotta belirlenecek. |
| Sahte teslim? | Görevli tartar ve doğrular; teslim başına tek puan; her işlem denetim kaydında. |
| Ölçeklenir mi? | Modüler backend; SQLite'tan PostgreSQL'e geçiş Prisma ile tek ayar. |

Hukuk ve ekonomi soruları için kısa cevaplar: `docs/UYGULANABILIRLIK.md` §7.

## Söylenmeyecekler

- Ölçülmemiş saha sonucu ("şu kadar ton azalttık").
- Kaynaksız eşdeğerlik ("şu kadar ağaç").
- İBB Kemerburgaz veya başka tesisle ortaklık varmış gibi bir ifade.
