# WASTE Genişleme Araştırması (20.12.2026)

Not: Araştırma web aramasıyla yapıldı; hukuki metinlerin birincil kaynağına (Resmi Gazete konsolide metin) her yerde inilemedi. İşaretler: **[D]** doğrulandı (kaynak okundu), **[K]** kaynak haber/ikincil, **[?]** doğrulanamadı. Hukuki hiçbir sonuç avukat görüşü yerine geçmez.

## 1. Hukuk: KVKK ve blokzincir

**KVKK md.7** (veri sorumlusu, işleme sebebi ortadan kalkınca veriyi resen veya talep üzerine siler, yok eder ya da anonim hale getirir) **[K]**: [KVKK silme/yok etme yönetmeliği özeti](https://www.kvkk.gov.tr/Icerik/4239/100-Soruda-Kisisel-Verilerin-Korunmasi-Kanunu). Kanun "anonim hale getirmeyi" de seçenek sayar; bu, zincir dışı veri silinince zincirdeki kaydın anlamsızlaşması yaklaşımına kapı açar (yorum, avukata sorulmalı).

- **KVKK Kurulu'nun blokzincire özel rehberi/kararı: doğrulanamadı [?].** Yapılan aramada bulunmadı. Kurum, blokzincir ve KVKK konulu bir "Çarşamba Semineri" düzenlemiş ([kvkk.gov.tr etkinlikler](https://www.kvkk.gov.tr/Icerik/2020/Etkinlikler?page=15)); bağlayıcı bir metin değil. Akademik/sektör kaynakları: [Güçlütürk, KVKK Dergisi](https://dergipark.org.tr/en/download/article-file/904827), [Blockchain Türkiye KVKK raporu](https://bctr.org/wp-content/uploads/2022/11/KVKKRaporuV03.pdf) (kişisel veriyi zincirde tutmamayı öneriyor).
- **EDPB Guidelines 02/2025, Sürüm 2.0, kabul 07.07.2026 [D]** ([PDF](https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_202502_blockchain_v2_en.pdf), metni okudum). Türkiye için bağlayıcı değil, ama KVKK'nın GDPR ile benzerliği nedeniyle yol gösterici:
  - Açık/kimlikli veri, şifreli veya düz hash'li veri zincire yazılması "tavsiye edilmez"; bu formlar zincir dışında tutulmalı (md.104).
  - Zincirde yalnız kanıt niteliğinde veri: işaretçi, kriptografik taahhüt (commitment) veya **anahtarlı/tuzlu hash**; doğrulama verisi kontrolörün sisteminde (md.54). Tuzlu/anahtarlı hash de **kişisel veri sayılır** (md.52); anahtar/tuz silinince bağlantı kopar. Tuzsuz hash yetersiz.
  - Mükemmel gizleyen taahhüt + özgün veri silinince zincirdeki taahhüt işe yaramaz hale gelir (md.53).
  - İzinli (permissioned) zincir tercih edilmeli: sorumluluk dağılımı net (md.40).
  - Silme hakkı "tasarımdan itibaren" sağlanmalı; zincirde silme pratik değilse veri anonimleşebilmeli, aksi halde blokzincir dışı araç düşünülmeli (md.103). DPIA (etki değerlendirmesi) zorunlu sayılır (§4.9).
- **Çelişki sonucu:** Kişisel veri doğrudan zincirde ise md.7 ile çelişir. Önerilen desenler (WASTE için): (a) kişisel veri yalnız veritabanında, zincire sadece anahtarlı hash/taahhüt (şu an kodda böyle bir zincir mantığı varsa kontrol edilmeli); (b) izinli zincir; (c) kullanıcı başına silinebilir anahtar (crypto-shredding). Açık rıza + aydınlatma metni ve VERBİS/envanter yükümlülükleri ayrıca gerekir.
- **Avukat görüşü gerekir:** hash/taahhüdün KVKK'da "anonim" sayılıp sayılmayacağı; tuz silmenin md.7 "yok etme" tanımını karşılayıp karşılamadığı.

## 2. Sadakat/ödül: parasal değer ve fatura indirimi

- **6493 sayılı Kanun:** elektronik para = fon karşılığı ihraç edilen, elektronik saklanan ve ihraççı dışındaki kişilerce de ödeme aracı kabul edilen parasal değer (md.3, [kanun metni](https://www.alomaliye.com/2013/06/27/odeme-ve-menkul-kiymet-mutabakat-sistemleri-6493-sayili/amp/)) **[D]**. Fonla satın alınmayan, yalnızca atık karşılığı verilen puan "fon karşılığı" olmadığı için e-para tanımına girmeme **ihtimali yüksek, ama bu benim yorumum**. Puan **TL'ye çevrilebilir, nakde dönüşür, üçüncü kişilere devredilir veya birçok ayrı işyerinde geçerli** hale gelirse ödeme aracı/e-para riski artar. Kanun/Yönetmelikteki sınırlı ağ ve sadakat istisnalarının tam metni **doğrulanamadı [?]** ([yönetmelik 01.12.2021, RG 31676](https://resmigazete.gov.tr/eskiler/2021/12/20211201-1.htm)).
- **Hediye çeki vergisi [K]:** GİB özelgesi: hediye çeki satışı avans sayılır, KDV kullanımda doğar ([özelge](https://www.lexpera.com.tr/mevzuat/ozelgeler/64597866-105-15439-sayili-ozelge-1)); sadakat/para-puan KDV uygulaması ayrı özelgelerde ([alomaliye](https://www.alomaliye.com/2022/01/19/sadakat-kart-islemleri-kdv/)). Kullanıcıya verilen ödülün gelir vergisi/stopaj durumu **doğrulanamadı [?]**. Kampanya mevzuatı (Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği, çekiliş/hediye kuralları) **bu araştırmada doğrulanamadı [?]**.
- **Doğal gaz faturası indirimi:** Tarife EPDK düzenlemesindedir. Örnek: EPDK, İGDAŞ sistem kullanım bedelini düşürdü (fatura etkisi %12,13), İGDAŞ karara yargıda itiraz etti ([NTV](https://www.ntv.com.tr/turkiye/dogalgazda-indirim-karari-yargida,4JtXXvmmgkuQ_NiLf5sn4w), ~2022 haberi **[K]**). Bankalarla taksit kampanyaları var ([NTV](https://www.ntv.com.tr/ekonomi/igdastan-dogalgaz-faturasina-taksit,_wpq9BAEWEiyULeYt2cx9A)) ama bunlar ödeme kolaylığıdır, fiyat indirimi değil. **Atık karşılığı kişiye özel fatura indirimi yapan örnek bulunamadı [?].** Pratik yol: dağıtım şirketi (İGDAŞ vb., çoğu belediye iştiraki) ile protokol; teknik olarak abonenin ödemesine "ödeme/mahsup" olarak yansıtmak, tarife indirimi değil. EPDK mevzuatına uygunluk, abonelere eşit muamele ve belediye bütçe mevzuatı avukata sorulmalı.
- **Avukat görüşü gerekir:** puanın nakde/başka işyerine dönüşmesi, kampanya/hediye çeki yapısı, gaz faturası mahsubu, KDV/stopaj.

## 3. Benzer gerçek örnekler

| Program | Detay | Kaynak |
|---|---|---|
| **DOA (Depozito Yönetim Sistemi)**, Çevre Bakanlığı | 01.07.2026'da ülke çapında; ambalaj başı **1 TL** (pilotta 0,25 TL); DOA uygulamasında dijital cüzdan, bankaya aktarım/ATM [K] | [NTV](https://www.ntv.com.tr/ntvpara/1-sise-1-tl-bugun-devreye-girdi-1730890) |
| İBB/İSBAK pet şişe makineleri | İstanbulkart'a 0,33 L = 2 kuruş, 1 L = 6 kuruş, 1,5 L = 9 kuruş (2018-19 haberi, güncel durum doğrulanamadı) | [NTV](https://www.ntv.com.tr/turkiye/istanbulda-1-yilda-4-1-milyon-atik-sise-donusturuldu,wTSTYV28XU2v_kmcyOap6w) |
| Gebze mobil atık aracı | 1 puan = 1 TL, 1 kg plastik = 3 TL (tarih belirtilmemiş) [K] | [Ekonomi](https://www.ekonomigazetesi.com/sehirler/gebzede-atiklar-kentkarta-puan-olarak-yuklenecek-91575) |
| Körfez (Kocaeli) sıfır atık noktaları | Atık karşılığı Kent Kart'a puan; oran belirtilmemiş [K] | [Habertürk](https://www.haberturk.com/kocaeli-haberleri/115453546-korfezde-atiklar-artik-ulasim-puanina-donusuyor) |
| Menteşe (Muğla) | "Atığı getir, kartını yükle" protokolü [K] | [BirGün](https://www.birgun.net/haber/mentese-belediyesi-ve-mugla-buyuksehir-arasinda-protokol-imzalandi-atigi-getir-kartini-yukle-382850) |
| Kızılcahamam pilotu | Tartılan atık için puan, yerel esnafta alışveriş çeki [K] | [Habertürk](https://www.haberturk.com/kizilcahamam-da-13-gunde-120-bin-atik-toplandi-3899188) |
| Yurtdışı: Bower→Plovie (İsveç/İngiltere), Recyclebank (ABD/İngiltere, gıda atığı programı da var) | Puan/kupon veya nakit; **puan-TL/kg oranı bulunamadı [?]** | [Plovie](https://apps.apple.com/gb/app/plovie-recycle-get-rewarded/id1246505632), [BusinessGreen](https://www.businessgreen.com/news/2262901/recyclebank-launches-new-food-waste-reward-scheme) |

Çıkarım: Türkiye'de benzer programlar kamu/belediye ve **ulaşım kartı veya DOA cüzdanı** üzerinden yürüyor; ayrıca kullanıcıya nakit/puan veren aktör Bakanlık. Organik (gıda) atık için ödüllü bir ulusal program **bulunamadı [?]**; alan boş görünüyor ama bu "yok" kanıtı değil.

## 4. Gerçek veri kaynakları

- **TÜİK Atık İstatistikleri 2024** (10.11.2025): 1.392 belediye 32,3 milyon ton belediye atığı topladı; kişi başı 1,09 kg/gün; %88,9 atık işleme tesisine, %10,9 belediye çöplüğüne **[D]** ([özet](https://www.alomaliye.com/2025/11/10/atik-istatistikleri-2024/); birincil: tuik.gov.tr bülteni, doğrudan okunamadı). 2022: 30,3 Mt, 1,03 kg/kişi/gün [K]. **Organik/gıda atığı payı TÜİK bülteninde bulunamadı [?]**; tek belediye örneğinde mutfak atığı %67 (Çayırova 2022, ülke geneli değil) ([ÇŞİDB karakterizasyon rehberi](https://webdosya.csb.gov.tr/db/cygm/icerikler/gng2024-8at-kkarakter-zasyonuklvz-20241219090945.pdf), [7. Çevre Durum Raporu](https://webdosya.csb.gov.tr/db/cis/edergi/7_State_Of_Environment_Report_Of_Turkiye/files/basic-html/page214.html) bileşim grafiği sayıları okunamadı). Katsayı için bu raporun grafiğine el ile bakılmalı.
- **Sıfır Atık / SABİS:** SABİS belge/kurum sistemidir (UÇBS üzerinden erişim), bireysel puan sistemi bulunamadı ([ÇŞİDB kılavuz 2026](https://webdosya.csb.gov.tr/v2/cygm/2026/08/S-f-r-At-k-Belgesi-Yard-m-K-lavuzu-20260813101414.pdf)). API/açık veri olduğu doğrulanamadı [?].
- **İBB Açık Veri** ([data.ibb.gov.tr](https://data.ibb.gov.tr/en/dataset/yillara-gore-atiktan-geri-kazanim-miktarlari)): "yıllara göre atıktan geri kazanım miktarları" veri seti var; doğal gaz tüketimi veri seti bulunamadı [?]; lisans ve API şartları sayfadan doğrulanmalı [?] (İzmir portalının CC lisansı İBB için geçerli değil). EPDK/BOTAŞ/İGDAŞ veri kaynakları bu araştırmada taranmadı.
- **Önerilen yöntem:** yalnız lisansı doğrulanmış veriyi içeri al; kaynak, tarih ve lisansı `config/coefficients.json` notuna yaz (katsayı inceleme kuralı).

## 5. Ölçek ve giriş modelleri

Aşağıdaki kapasite/maliyet **mühendislik tahminidir, bu araştırmada ölçülmedi/doğrulanmadı [?]**; yük testi ile doğrulanmalı.

| Kullanıcı | Mimari | Kaba aylık altyapı (tahmin) |
|---|---|---|
| 100 | Tek VM, SQLite (WAL) yeter, günlük yedek | ~5-20 USD |
| 1k | Tek VM + PostgreSQL (yönetilen veya aynı makine), bağlantı havuzu | ~20-60 USD |
| 10k | Postgres yönetilen + 2 uygulama örneği, yük dengeleyici, Redis önbellek/oran sınırı, arka plan kuyruğu (puan/CO2e hesabı, bildirim) | ~150-400 USD |
| 100k | Okuma kopyası, yatay ölçek, kuyruk (RabbitMQ/SQS), CDN, gözlemlenebilirlik, tablo bölümleme (teslimat/defter), DR; ekip ve güvenlik denetimi maliyeti ağır basar | ~1.000-3.000+ USD |

Darboğaz tahmini: yazma yükü teslim sayısıyla (kullanıcı sayısıyla değil) ölçeklenir; puan defteri (ledger) değişmez ekleme-tabanlı tasarlanmalı. SQLite→Postgres geçişini şimdiden şema/ORM düzeyinde hazırlamak ucuzdur.

**Giriş modelleri:** Bireysel: e-posta/telefon + parola, ileride e-Devlet ile kimlik doğrulama (kurum anlaşması ve onay süreci gerekir, **doğrulanmadı [?]**). Kurumsal: kurum hesabı + roller (yönetici/görevli/izleyici), çok kiracılı (tenant) ayrım, OIDC/SAML SSO (Azure AD, Google Workspace), denetim günlüğü. Kurum puanları bireylerinkinden ayrı defterde tutulmalı.

## Sonuç tablosu

| Özellik | Değerlendirme | Gerekçe |
|---|---|---|
| Zincir dışı veri + zincirde yalnız anahtarlı hash/taahhüt | **Uygulanabilir** | EDPB md.52-54 ile uyumlu; silinebilir anahtar |
| İzinli (permissioned) zincir | **Uygulanabilir** | EDPB md.40 tercih ediyor |
| Zincirde kimlikli/şifreli kişisel veri | **Önerilmez** | md.7 silme ile çelişir; EDPB md.104 |
| Puan → partner indirim kodu (kapalı, devredilemez, nakde dönmeyen) | **Uygulanabilir** (avukat onayı) | e-para tanımına girme riski düşük görünüyor (yorum) |
| Puan → hediye çeki (üçüncü taraf, çok işyeri) | **Riskli** | ödeme aracı/vergi/kampanya yönü belirsiz |
| Puan → nakit/TL cüzdan, devredilebilir puan | **Önerilmez** (lisanssız) | 6493 e-para/ödeme hizmeti riski; DOA'yı Bakanlık yürütüyor |
| Doğal gaz faturası indirimi (dağıtım şirketiyle protokol) | **Riskli** | EPDK tarifesi; örnek bulunamadı; belediye/dağıtım iştiraki ile pilot |
| Kurumsal hesap + SSO | **Uygulanabilir** | standart desen |
| e-Devlet girişi | **Riskli (süreç)** | kurum başvurusu gerekir, doğrulanmadı |
| 100k kullanıcı ölçeği | **Uygulanabilir** (aşamalı) | Postgres + kuyruk; maliyet tahmini doğrulanmadı |
| Gerçek veriyle katsayı/puan kalibrasyonu | **Uygulanabilir** | TÜİK/ÇŞİDB verisi var; organik payı için birincil rapor okunmalı |

## Avukat görüşü gerekir (liste)

1. Zincirdeki hash/taahhüdün KVKK'da kişisel veri/anonim sayılması ve crypto-shredding'in "yok etme" sayılması.
2. Aydınlatma, açık rıza, VERBİS, yurt dışı aktarım (bulut/zincir düğümleri).
3. Puanın e-para/ödeme aracı sayılma riski, sınırlı ağ istisnası, BDDK/TCMB izni gerekip gerekmediği.
4. Hediye çeki/indirim kodu: kampanya mevzuatı, KDV, kullanıcıya ödül gelir vergisi.
5. Doğal gaz faturası mahsubu: EPDK, dağıtım şirketi ve belediye mevzuatı, abone eşitliği.
6. Kurum puanlama/derecelendirmesinin haksız rekabet ve itibar boyutu.
