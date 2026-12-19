# UYGULANABILIRLIK.md — Hukuk, ekonomi, sürdürülebilirlik ve uygulama

> Bu belge ürün kararlarına dönüşen çerçeveyi verir. **Hukuki görüş değildir.** Pilot öncesinde bir avukat ve çevre mühendisiyle doğrulanmalıdır. Mevzuat bilgileri 19 Aralık 2026 itibarıyla kontrol edilmiştir.

## 1. WASTE'in konumu (en önemli karar)

**WASTE bir yazılım ve kayıt platformudur. Atığı kendisi taşımaz, işlemez, satmaz.**

- Toplama ve taşıma: belediye veya lisanslı firma.
- İşleme (kompost, biyogaz): çevre izni ve lisansı olan tesis.
- WASTE'in işi: ayrıştırmayı teşvik etmek, tartımı ve teslimi kayıt altına almak, kuruma rapor ve iklim tahmini sunmak.

Bu konum, lisans gerektiren faaliyetleri ekibin dışında tutar ve ürünü yasal olarak hafif kılar. Sunumda da bu şekilde anlatılır.

## 2. Mevzuat ve ürüne etkisi

| Mevzuat | Ne söylüyor (özet) | WASTE'e etkisi |
|---|---|---|
| **2872 sayılı Çevre Kanunu** | Atık yönetiminin temel kanunu | Diğer düzenlemelerin dayanağı |
| **Sıfır Atık Yönetmeliği** (RG 12.07.2019, 30829) | EK-1 listesindeki bina ve yerleşkeler (kamu kurum ve kuruluşları dahil) sıfır atık yönetim sistemi kurmak ve belge almakla yükümlü. Biriktirilen atıklar lisanslı tesislerde işlenir. 2024/4 sayılı Cumhurbaşkanlığı Genelgesi denetimi sıkılaştırdı | **Ana iş fırsatı:** yükümlü kurumların atığı ölçme ve raporlama ihtiyacı var. Ayrıca teslim edilen atığın lisanslı tesise gittiği kayıtta görünmeli |
| **Kompost Tebliği** ve **Mekanik Ayırma, Biyokurutma ve Biyometanizasyon Tesisleri ile Fermente Ürün Yönetimi Tebliği** | Biyobozunur atığı işleyen tesisler çevre izni ve lisansı alır | WASTE tesis değildir; işleme ortağı lisanslı olmalı. Uygulamada "işlendi" bilgisi sadece tesisten gelen belgeyle gösterilir |
| **İnsan Tüketimi Amacıyla Kullanılmayan Hayvansal Yan Ürünler Yönetmeliği** (RG 24.12.2011, 28152) | Biyogaz ve kompostta kullanılacak yemek artıkları bu yönetmeliğin kapsamına girebilir; işleme yöntemi kurallara bağlı | Et ve süt içeren yemek atığı ile sebze-meyve atığı **ayrı atık türü** olarak tutulur. Tesis hangi türü kabul ediyorsa ona yönlendirilir |
| **7552 sayılı İklim Kanunu** (RG 09.07.2025) | Emisyon Ticaret Sistemi ve karbon kredisi düzenlendi. Karbon kredisi, bağımsız kuruluşlarca doğrulanmış ve belgelenmiş azaltımdır | WASTE'in CO₂e değeri **karbon kredisi değildir ve öyle sunulamaz.** Arayüzde "tahmini potansiyel" yazar. Gelecekte doğrulanmış proje olarak kredilendirme ayrı bir süreçtir |
| **6698 sayılı KVKK** ve 2024 değişikliği | Aydınlatma yükümlülüğü; işleme şartları; yurt dışına aktarım yeni kurallara bağlandı. Kurul 2026'da aydınlatma ve açık rıza metinlerinin ayrı düzenlenmesi gerektiğine dair ilke kararı yayımladı | Kayıt ekranında aydınlatma metni bağlantısı (V1). Açık rıza gerekirse ayrı metin. Veri minimizasyonu: ad, e-posta, parola özeti. Konum, T.C. kimlik no ve fotoğraf yok. Sunucu yurt dışındaysa aktarım kuralları geçerli; pilotta yurt içi barındırma tercih edilir |
| **Gıda güvenliği** | Yenilebilir gıdanın bağışı ayrı kurallara tabidir (doğrulanmadı) | WASTE yenilebilir gıdayı atık olarak puanlamaz. Bağış yönlendirmesi P2; hukuki inceleme olmadan yapılmaz |
| **Ödül / puan** | Puanın para veya hediyeye dönüşmesi tüketici ve vergi mevzuatına girebilir (doğrulanmadı) | Puan şimdilik sadece gösterge; paraya dönüşmez, harcanamaz. Ödül ortaklıkları sözleşme ve hukuki inceleme sonrası |

## 3. Kodda ve tasarımda karşılığı (hackathon içinde)

| Kural | Nerede | Sürüm |
|---|---|---|
| CO₂e her yerde "tahmini potansiyel" etiketiyle; "karbon kredisi" ve "kesin azaltım" ifadesi yasak | Frontend metinleri, sunum | V2 |
| Kayıt ekranında KVKK aydınlatma metni bağlantısı (`/kvkk` sayfası) | Frontend | V1 |
| Sadece ad, e-posta, parola özeti toplanır | Şema (zaten öyle) | V0 |
| Atık türleri en az "sebze-meyve" ve "pişmiş yemek" olarak ayrı | `coefficients.json` | V0 |
| Yenilebilir gıda uyarısı: "Yenilebilir durumdaki gıdayı atık olarak teslim etmeyin" | Teslim formu | V1 |
| Puanın parasal değeri olmadığı yazılır | Vatandaş ana sayfası | V2 |
| "İşlendi" durumu yok; sadece "doğrulandı" var | Durum makinesi (zaten öyle) | V0 |

## 4. Ekonomi

### 4.1 Kim ödüyor? (gelir modeli hipotezleri)

| Müşteri | Neden öder | Model |
|---|---|---|
| **Sıfır atık yükümlüsü kurumlar** (kamu kurumları, kampüsler ve EK-1'deki diğer yerleşkeler) | Organik atığı ölçüp raporlamaları ve sistemi etkin uygulamaları gerekiyor | Yıllık kurumsal abonelik (nokta veya kullanıcı başına) |
| **Belediyeler** | Organik atığın düzenli depolamaya gitmesi maliyetli; ayrı toplama verisi planlama sağlar | Proje bazlı lisans, pilot |
| **Restoran ve yemek şirketleri** | Sürdürülebilirlik raporu, israfın azaltılması | Düşük ücretli paket |
| **Biyogaz / kompost tesisleri** | Daha temiz ve öngörülebilir hammadde | İleride: aracılık veya veri hizmeti |

Bunlar **hipotezdir.** Ödeme isteği pilot görüşmeleriyle doğrulanmalıdır. Vatandaştan ücret alınmaz.

### 4.2 Maliyet kalemleri

- Yazılım: barındırma, bakım, destek (düşük; SQLite'tan PostgreSQL'e geçişle bile küçük ölçekte sınırlı).
- Donanım (opsiyonel): toplama noktası başına tartı. Kurumun mevcut tartısı ve manuel giriş ile başlanabilir; donanım zorunlu değildir.
- Operasyon: görevli zamanı (doğrulama birkaç saniye; mevcut sıfır atık sorumlusu yapabilir).
- Puan bütçesi: puan paraya dönüşmediği sürece maliyeti yok.

Rakam vermiyoruz; gerçek fiyatlar ve maliyetler pilotta toplanacak.

### 4.3 Birim ekonomisi göstergeleri (pilotta ölçülecek)

- Kilogram başına toplama maliyeti
- Aktif kullanıcı ve tekrar teslim oranı
- Doğrulanan / beyan edilen ağırlık oranı (sahte veya hatalı kayıt göstergesi)
- Nokta başına aylık doğrulanmış kg ve tahmini CO₂e

## 5. Sürdürülebilirlik

| Boyut | WASTE'in katkısı | Dürüstlük sınırı |
|---|---|---|
| Çevresel | Organik atığı düzenli depolamadan ayırıp biyogaza yönlendirmek metan salımını azaltır | Gerçek azaltım tesis verisi ile doğrulanana kadar tahmindir |
| Sosyal | Kullanıcı katkısını somut sayıyla görür; kampüste farkındalık | Puan israfı teşvik etmemeli: yenilebilir gıda atık sayılmaz; günlük üst sınır pilotta |
| Ekonomik | Atık bir bertaraf maliyetinden hammaddeye döner | Gelir modeli hipotez |
| Proje sürdürülebilirliği | Modüler yapı, sözleşme, testler; ekip değişse de devam edebilir | Bakım için pilot sonrası sorumlu kişi gerekir |

## 6. Uygulama yol haritası (hackathon sonrası)

| Aşama | Süre (hedef) | Çıktı | Başarı ölçütü |
|---|---|---|---|
| 1. Doğrulama | 1–2 ay | 3–5 kurumla görüşme, lisanslı bir tesisle ön görüşme | En az bir kurumun pilot niyeti |
| 2. Kampüs pilotu | 1 dönem | 1–2 toplama noktası, manuel tartım, gerçek kullanıcılar | Doğrulanmış kg, tekrar katılım, görevli memnuniyeti |
| 3. Hukuki ve teknik sağlamlaştırma | Pilotla paralel | KVKK metinleri, sözleşmeler, PostgreSQL, yurt içi barındırma | Avukat ve çevre mühendisi onayı |
| 4. Genişleme | Pilot sonrası | Belediye veya ikinci kurum, tartı donanımı, tesis entegrasyonu | Ücretli ilk müşteri |

Başvurulabilecek destekler (uygunluk ve güncel çağrılar ayrıca kontrol edilmeli): üniversite teknoloji transfer ofisi ve kuluçka programları, TÜBİTAK girişimcilik programları, kalkınma ajansı çağrıları.

## 7. Jüri için kısa cevaplar

- **"Atık taşıma ve işleme lisansınız var mı?"** Gerekmiyor; WASTE bir kayıt ve raporlama platformu. Taşıma ve işleme lisanslı belediye ve tesislerde kalıyor.
- **"Bu karbon kredisi mi?"** Hayır. İklim Kanunu'na göre karbon kredisi bağımsız doğrulama ister. Biz tahmini potansiyel gösteriyoruz.
- **"Kişisel veri?"** Sadece ad, e-posta ve parola özeti. Konum ve kimlik numarası yok. Aydınlatma metni kayıt ekranında.
- **"Kim para öder?"** Sıfır atık yükümlüsü kurumlar. Ölçme ve raporlama ihtiyaçları zaten var. Vatandaş ücretsiz kullanır.
