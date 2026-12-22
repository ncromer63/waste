# SUNUM.md — Sunum ve demo planı

Sahip: C. Süre hedefi: **5 dakika sunum + demo** (jüri süresi farklıysa orantılı kısaltılır).

## Akış

| # | Bölüm | Süre | İçerik |
|---|---|---|---|
| 1 | Problem | 45 sn | Organik atık çöp sahasında oksijensiz çürür ve metan üretir. Evlerde, restoranlarda ve yemekhanelerde bu atık ayrılmadan çöpe gidiyor. |
| 2 | Çözüm | 45 sn | WASTE: organik atığı kaynağında tartan akıllı kutu + uygulama. Her kilogramın önlediği emisyon anında görünür. |
| 3 | Canlı demo | 2 dk | Aşağıdaki demo senaryosu |
| 4 | Etki | 45 sn | Tek metrik: önlenen kg CO₂e. Hesabın kaynağı (EPA WARM v16). |
| 5 | Sonraki adımlar | 30 sn | Organik tespiti, toplama rotası, kompost tesisi entegrasyonu, belediye paneli |
| 6 | Kapanış | 15 sn | Tek cümle: "Organik atığı çöpten çıkarıp ölçülebilir bir iklim eylemine dönüştürüyoruz." |

## Demo senaryosu

1. Uygulama ana ekranı açık: bugünkü CO₂e sayacı görünür.
2. Kutuya atık konur (gerçek tartı) **veya** simülatör hızlı modda çalıştırılır.
3. Sayaç canlı artar: "+0,8 kg atık → +0,58 kg CO₂e".
4. Kutular ekranında restoran kutusu eşiği geçer, "Toplama gerekli" uyarısı çıkar.
5. "Toplandı" düğmesine basılır, doluluk sıfırlanır.
6. Özet ekranında haftalık grafik ve toplam gösterilir.

## Yedek planlar

- Wi-Fi yoksa: telefon hotspot'u.
- Telefon bağlanamazsa: uygulamanın web sürümü dizüstünde.
- Her şey çökerse: T-112 ekran kaydı oynatılır.

## Olası jüri soruları

| Soru | Cevap |
|---|---|
| 0,72 nereden geliyor? | EPA WARM v16, gıda atığı: düzenli depolama ile kompost arasındaki fark (0,65 MTCO₂E/short ton). ABD ortalamasıdır, temkinli bir tahmindir. |
| Kutu atığın organik olduğunu nasıl biliyor? | Şu an bilmiyor; organik atık kutusu ayrı ve kullanıcı ayrıştırıyor. Tür tespiti sonraki adım. |
| Toplanan atık nereye gidiyor? | Hedefimiz kompost. Tesis entegrasyonu sonraki adım. |
| Neden kullanıcı bunu kullansın? | Katkısını somut bir sayıyla görüyor. İşletmeler için sürdürülebilirlik raporuna doğrudan veri. |
| Donanım maliyeti? | Yük hücresi + HX711 + ESP32 düşük maliyetli hazır parçalardır. (Fiyat söylenecekse güncel fiyat önceden kontrol edilir.) |
| Ölçeklenir mi? | Kutu sadece tek bir API ucuna veri gönderiyor; kutu sayısı artınca mimari değişmiyor. |

## Söylenmeyecekler

- Ölçülmemiş saha sonucu ("şu kadar ton azalttık" gibi).
- Kaynaksız eşdeğerlik ("şu kadar ağaç" gibi).
