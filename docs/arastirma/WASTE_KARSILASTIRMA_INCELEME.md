# WASTE — Mimari karşılaştırma ve teknik inceleme dosyası

**Tarih:** 19 Aralık 2026  
**Durum:** Ön inceleme ve karşılaştırma talimatı; Claude'un dosyaları henüz okunamadı.  
**Referans:** ChatGPT tarafından oluşturulan `WASTE_MASTER_MIMARI_V1-V4.md`.  
**Karşılaştırılacak kaynak:** Windows masaüstünde bulunan Claude'un `Waste` klasörü veya ZIP dosyası.

> Önemli: Claude'un dosyalarına bu çalışma ortamından erişilemiyor. Aşağıda Claude'a ait doğrulanmış hata, başarı veya puan bulunmamaktadır. Bu belge, mevcut ChatGPT planının öz eleştirisini ve Claude'un yerel dosyalara erişerek tamamlayacağı karşılaştırma görevini içerir.

## 1. Değişmeyecek hedefler

- WASTE projesinin atık yönetimi ve iklim eylemiyle ilişkisi ürünün merkezinde kalmalı.
- Ekip üç kişiden oluşuyor; teslim süresi toplam 24 saat.
- Hacı repo yaklaşımından yararlanılacak: belirgin sorumluluklar, tutarlı API sözleşmesi, bağımsız inceleme, kalite kapıları ve kayıtlı kararlar.
- Geliştirme V0, V1, V2, V3, V4 şeklinde birbirini izleyen çalışır sürümler üretecek.
- Sırf sistem kapsamlı görünsün diye ekstra teknoloji, model veya servis eklenmeyecek.
- Fiziksel donanım, simülasyon ve ölçülmüş/hesaplanmış sonuçlar birbirinden ayrılacak.

## 2. ChatGPT planının öz eleştirisi

| Konu | Mevcut planın güçlü tarafı | İyileştirilmesi gereken taraf |
|---|---|---|
| Repo | Backend/frontend/management sınırları ve sahiplik belirgin | Üç repo, 24 saatte kurulum ve koordinasyon maliyeti yaratabilir; aynı sözleşme disiplini daha yalın bir düzenle sağlanabiliyorsa kıyaslanmalı |
| Backend | Modüler monolit, FastAPI, tip doğrulama, SQLite | A kişisine kimlik doğrulama, veri tabanı, işlem zinciri, emisyon ve analitik aynı anda yüklenmiş; en küçük çalışan dilim öne alınmalı |
| Frontend | React/TypeScript, mock ile paralel gelişim | Kullanıcı, operatör, kurum ekranlarının tamamını ayrı ayrı tasarlamak süreyi aşabilir; ortak bileşenler ve az ekran şart |
| Veri | Gram birimi, kurum yetkisi, kayıt durumları, transaction | Planın 13 tabloluk aday şeması ilk demo için fazla; kullanılmayan tablolar ve parti dağıtımı sonraya bırakılabilmeli |
| API | OpenAPI, contract tag ve kilitlenen frontend sözleşmesi | Hacı'daki tüm sözleşme altyapısını aynen kurmak yerine ilk iki saatte otomatik şema ve uyum kontrolüne öncelik verilmeli |
| İklim | Baseline/alternatif senaryo, faktör sürümü, teyit ayrımı | ABD kaynaklı WARM örnek faktörleri Türkiye'ye özel doğrulanmış ölçüm değildir; coğrafya, işlem yolu ve birim açık kalmalı |
| IoT | Donanım çalışmazsa manuel/simülasyon alternatifi | Cihazın gerçek kapasitesi ve sensör doğruluğu gözlenmeden otomatik atık ölçümü veya sınıflandırma vaat edilmemeli |
| Teşvik | Tekrar ödülü engelleyen kayıt defteri | Puanlar fazla atık üretmeyi teşvik etmemeli; azaltım ve doğru ayrıştırma öne çıkmalı |
| Test | Negatif senaryolar, bağımsız kontrol, son 4 saat tamponu | Her aşamada çok sayıda test hedefi var; uçtan uca asgari test ile P0 hata testleri önce gelmeli |
| Ajan | Geliştirme ajanları çalışma zamanından ayrılmış | Çok sayıda ajan, skill veya doküman oluşturmak yerine kısa AGENTS.md, görev kartı ve inceleme yeterli olabilir |
| Ürün | Gerçekleşen işlem ile niyet birbirinden ayrılıyor | İlk 24 saat için tesis, toplama, kompost ve bağış akışlarının hepsini uygulamak zorunlu olmamalı |
| Yönetim | Sürüm kapıları, freeze, rollback, görev sahipliği | Yönetim reposu yalnızca gerçekten kullanılan belgeleri barındırmalı; belge üretimi çalışan ürünü geciktirmemeli |

**Sonuç:** ChatGPT planı güvenilir ve kapsamlı bir taslak, fakat 24 saat için tüm özelliklerin eksiksiz gerçekleştirilmesi garanti değildir. Claude'un daha yalın bir akış veya ekip dağılımı önermesi durumunda bundan yararlanılmalı. Teknoloji seçimi değişmez bir şart değildir.

## 3. Claude tarafından uygulanacak karşılaştırma

Claude, masaüstündeki Waste klasörünün ve ZIP'in içeriklerini yerel olarak incele. Kullanıcıdan ChatGPT referans MD'sinin yolunu al veya kullanıcı dosyayı sana sağladıysa onu kullan. Her iki kaynak da okunmadan kesin karşılaştırma yapma.

1. Bütün repo ve dosyaların ağacını çıkar. ZIP varsa güvenli biçimde oku; bağımlılık klasörlerini, binary dosyaları ve gizli değerleri rapora dökme.
2. README, AGENTS.md, CLAUDE.md, mimari, veritabanı, API, sürüm planı, sprint, test, bağımlılık, donanım, CI ve deployment belgelerini ayrı ayrı incele.
3. Plan ile uygulanmış kodu birbirinden ayır. Bir özellik yalnızca belgede yer alıyorsa çalışıyor olarak işaretleme.
4. Varsa mevcut kodun test/build komutlarını güvenilir kaynak ve yerel şartlara göre, hassas verileri paylaşmadan çalıştır. Çalıştırılamayan kontrolleri açıkça yaz.
5. Her farklılık için dosya yolu, bölüm ya da satır referansı ve gerekçe göster.
6. ChatGPT planını otomatik olarak üstün kabul etme. Claude'un daha iyi tasarladığı konuları koru, iki planın da yanlışlarını belirt.
7. Son bölümde uygulanabilir birleşik mimariyi ve somut görev listesini çıkar. Kullanıcının onayı olmadan mevcut dosyaları değiştirme.

## 4. Doldurulacak karşılaştırma matrisi

| İnceleme | ChatGPT referansı | Claude planı / uygulaması | Karar |
|---|---|---|---|
| Ürün amacı ve kapsam | Organik atık ve iklim etkisi | İncelenecek | Açık |
| Repo organizasyonu | 3 repo; modüler monolit | İncelenecek | Açık |
| Backend teknoloji | Python/FastAPI | İncelenecek | Açık |
| Frontend teknoloji | React/TS/Vite | İncelenecek | Açık |
| DB ve migrasyon | SQLite, numaralı migrasyonlar | İncelenecek | Açık |
| API sözleşmesi | OpenAPI, tag/lock, mock | İncelenecek | Açık |
| Yetki ve güvenlik | Server-side rol/kurum kontrolü | İncelenecek | Açık |
| Tutarlılık | State machine, idempotency, audit | İncelenecek | Açık |
| İklim etkisi | Kaynaklı senaryo hesabı | İncelenecek | Açık |
| Donanım | HTTP adaptörü, manuel/sim fallback | İncelenecek | Açık |
| Ekip ve koordinasyon | Backend / frontend / QA+entegrasyon | İncelenecek | Açık |
| Sürüm ve teslim | V0–V4, son 4 saat tampon | İncelenecek | Açık |
| Test ve kurulum | CI, gerekli negatif test, temiz kurulum | İncelenecek | Açık |
| Geliştirme ajanları | Dosya sahipliği, bağımsız kontrol | İncelenecek | Açık |

## 5. Önerilen asgari teslim çizgisi

| Süre | Sürüm | Çalışması gereken ürün | A: backend | B: frontend | C: entegrasyon/QA |
|---|---|---|---|---|---|
| 0–2 saat | V0 | Proje açılıyor, sözleşme, mock | API + şema | UI iskeleti/mock | Kurulum, kapsam, görev kartları |
| 2–7 saat | V1 | Atık kaydı + doğrulama + kalıcılık | CRUD, doğrulama | Form ve geçmiş | Uçtan uca test |
| 7–12 saat | V2 | İşlem durumu + iklim senaryosu + panel | İşlem/hesap | Sonuç ve panel | Faktör/birim kontrolü |
| 12–17 saat | V3 | İsteğe bağlı teşvik, trend, cihaz | P0 düzeltme, event | Son ekranlar | Manuel/cihaz fallback |
| 17–20 saat | V4 | Stabil sürüm, kritik testler | Hata düzeltme | Hata düzeltme, build | Temiz kurulum, release |
| 20–24 saat | Teslim | Dondurulmuş çalışan demo | Kritik düzeltme | Kritik düzeltme | Prova ve yedek |

**Kesinti kuralı:** V1 çalışmıyorsa V3 donanım veya teşvik özelliklerine başlanmaz. V2 yetişmezse tek güvenilir işlem senaryosu korunur. Fiziksel sensör sonuç üretmiyorsa etiketli simülatör ve manuel kayıt kullanılır. Son dört saat yeni işlev için değil, hataları giderme ve teslim içindir.

## 6. Raporun nihai yapısı

Claude, iki kaynağı inceledikten sonra aşağıdaki başlıklarla `WASTE_NIHAI_KARSILASTIRMA.md` üret:

- Yönetici özeti: hangi yaklaşım neden daha uygun?
- İncelenen dosyalar ve doğrulanmamış alanlar.
- Claude'un üstün olduğu noktalar.
- ChatGPT'nin üstün olduğu noktalar.
- Her iki taslağın ortak eksikleri ve çelişkileri.
- P0: teslimi bloke eden sorunlar (kanıt, etki, çözüm, sahip, kabul ölçütü).
- P1: demo için yararlı iyileştirmeler.
- P2: 24 saat sonrasına ertelenecek işler.
- Ortak nihai repo ağacı, çalıştırma ve sözleşme düzeni.
- Üç kişiye ayrılmış saatlik görevler ve V0–V4 kabul kapıları.
- Çalıştırılan/başarısız/çalıştırılmayan testler.
- Açık varsayımlar, riskler ve karar bekleyen maddeler.

**Puanlama:** Ürün uyumu %20, 24 saatte teslim edilebilirlik %25, mimari/contract %20, veri ve iklim doğruluğu %15, entegrasyon/güvenilirlik %10, ekip ve test %10. Her ölçüt için 0–5 puan yalnızca incelenen kanıtla verilir. İncelenmeyen alana sıfır veya varsayımsal puan verilmez; değerlendirme dışı kalır ve toplamda kapsama oranı gösterilir.

## 7. Son not

Bu belge doğrudan Claude'a verilebilir. Gerçek karşılaştırmanın oluşması için Claude'un Waste dosyalarının ve ChatGPT'nin master mimarisinin birlikte okunması şarttır. Şu an Claude'un ZIP'ine erişilmediği için nihai mimari seçimi veya Claude'a ilişkin hata iddiası yapılmamıştır.
