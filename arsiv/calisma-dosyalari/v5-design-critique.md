# WASTE V5 arayüz tasarım denetimi (salt okunur)

Kapsam: `_wt/v5fe/src/features/` altındaki sayfalar. Yöntem: design-critique, accessibility-review ve ux-copy iskeletleri. Kaynak kod satır satır okundu. Hesaplanan kontrast oranları aşağıda.

**Denenmeyenler:** Canlı tarayıcı gezintisi, 375 px görsel kontrol ve ekran okuyucu testi yapılmadı. Bulgular kaynak koda dayanır. Boyutlar Tailwind sınıflarından çıkarıldı (`py-1.5 text-xs` ≈ 28 px gibi), ölçülmedi.

**Not:** Başka bir ajan şu an `app/styles.css` dosyasını değiştiriyor. Okuduğum anda şunlar vardı: genel `:focus-visible` halkası, `.reveal`, `.skeleton`, `.pb-safe` ve `prefers-reduced-motion` bloğu. Bu yüzden "odak halkası yok" bulgularını çoğunlukla "kapsandı" diye işaretledim. Yine de `focus:outline-none` kullanan alanları aşağıda ayrıca yazdım.

## Hesaplanan kontrast oranları (WCAG 1.4.3, gerçek renk karışımı)

| Metin | Zemin | Oran | Sonuç |
|---|---|---|---|
| `text-ink/65` | beyaz | 4.08 | **Geçmez** (4.5 gerekir) |
| `text-ink/65` | support | 3.91 | **Geçmez** |
| `text-ink/70` | beyaz | 4.70 | Geçer |
| `text-ink/70` | support | 4.48 | **Sınırda, geçmez** (support zemin üstünde `ink/70` kullanan küçük metinler) |
| `text-ink/70` | `bg-ink/5` | 4.50 | Sınırda |
| `text-ink/75` | beyaz / support | 5.43 / 5.14 | Geçer |
| `brand` | support | 7.21 | Geçer |
| beyaz | `danger` | 4.83 | Geçer |
| `danger` | `danger/5` | 4.47 | Sınırda (ErrorAlert, ret gerekçesi) |
| `accent` (#7CC242) | beyaz | 2.18 | **Metin veya ikon olarak kullanılmamalı**, yalnız süs |
| beyaz | `brand` %50 (disabled) | 2.45 | Devre dışı düğme, WCAG muaf ama okunmuyor |

Öneri: `text-ink/65` ve `text-ink/70` (support zeminde) yerine `text-ink/75` kullanın. Tek bir token tanımlayın, örneğin `--color-muted`.

---

# GRUP A: vatandaş sayfaları

Ortak gözlemler (A grubunun hepsi için):
- **A-O1 (P2):** Her sayfa aynı iskeleti tekrarlıyor: üst yazı, h1, paragraf, "Yenile" düğmesi. Bu tutarlı ve iyi. Ama her sayfa `text-3xl sm:text-4xl` ile başlıyor. `/seffaflik` ise `text-4xl sm:text-5xl` kullanıyor (TransparencyPage.tsx:386). Başlık ölçeğini tek bir `PageHeader` bileşeninde birleştirin.
- **A-O2 (P1):** Tüm dokunma hedefleri 44 px'in altında. `px-3.5 py-1.5 text-xs` ≈ 28-30 px; `px-4 py-2 text-xs` ≈ 32 px. Etkilenenler: Yenile düğmeleri, "Doğrula" rozet-bağlantısı, `CopyButton` (`py-1`, ≈ 26 px), sekmeler, filtre düğmeleri. Çözüm: bu bileşenlere `min-h-11` (44 px) ekleyin. 375 px'te birinci sınıf hedefi bunu zorunlu kılıyor.
- **A-O3 (P2):** Yükleme durumu tek tip: dönen halka (`LoadingState`, Feedback.tsx:3-14). İskelet (skeleton) yok, yerleşim atlıyor (layout shift). `.skeleton` sınıfı styles.css'te mevcut, kartlara bağlanmalı.
- **A-O4 (P2):** Başarı mesajları düz `bg-support` kutusu. Kutlama anı yok (aşağıda sayfa sayfa).
- **A-O5 (P2):** `LoadingState`'te dönen halka `animate-spin`. Reduced-motion bloğu bunu 0.001 ms'ye çeker, yani durur ve bilgi kaybolmaz (metin var). Doğru.

## A1. /seffaflik (TransparencyPage.tsx)

**İlk izlenim:** En zengin sayfa ve ürünün en güçlü hikâyesi (doğrulanabilir defter). Ama görsel olarak en "belge gibi" sayfa. Zincir fikri hiç görselleşmemiş, yalnız metin ve kutu var.

**Hiyerarşi ve boşluk**
- **P2** h1 (satır 386) çok büyük ve uzun ("Şeffaf Defter ve Makbuz Doğrulama"). 375 px'te üç satıra sarar. Kısaltın: "Şeffaf Defter".
- **P2** Özet şeridi (229-263) ile makbuz doğrulayıcı (404) aynı ağırlıkta. Sayfanın asıl eylemi "makbuzu doğrula". Doğrulayıcıyı özetin hemen altında tutun ama özet kartlarını daha hafif yapın (kenarlık yok, yalnız büyük sayı).
- **P3** Üç gizlilik sütunu (512-540) `text-xs` ve yoğun. 375 px'te üst üste yığılıyor, uzun. Katlanır (details) yapın.

**Tutarsızlıklar**
- **P2** Sayı kartları `p-5`, gün kartları `p-5`, doğrulayıcı `p-6 sm:p-8`. Üç farklı iç boşluk. 8 px ızgara için `p-6` standardı seçin.
- **P3** "Yenile" düğmesi (≈ 499) burada `px-4 py-1.5`, cüzdanda `px-4 py-2`. Birleştirin.
- **P2** Doğrulama adımlarında `aria-label` bir `span` üzerinde (satır ~481: `aria-label` + içerik "✓"). `role="img"` olmadan bazı ekran okuyucular etiketi okumaz. Ayrıca durum yalnız renk ve simgeyle veriliyor ("•" belirsiz).

**İlgi artırma fırsatları**
- **Count-up:** `Doğrulanmış Atık`, `Önlenen Emisyon`, `Teorik Enerji`, `Olay Sayısı` (satır 232, 240, 248, 256). Yalnız sunucudan gelen değeri 0'dan o değere sayın (≈ 900 ms, ease-out). `null` ise "—" kalsın.
- **Liste reveal:** Gün kartları (`TransparencyDaysList`, satır 40-110). `Reveal` bileşeniyle 60-80 ms kademe, en çok ilk 8 kart.
- **Zincir görselleştirme (en büyük fırsat):** Gün listesini dikey bir zincir olarak çizin: her kartın solunda küçük bir "blok" noktası ve aralarında ince çizgi. Gün satırında Merkle kökü kısa hash olarak zaten var. Kaydırdıkça çizgi aşağı doğru uzasın (`stroke-dashoffset`).
- **Doğrulama sonucu (kutlama anı):** `ReceiptVerificationSteps` (120-204). Adımlar sırayla belirsin (her adım 120 ms arayla) ve tamamı geçince tek kez onay işareti çizilsin (SVG `stroke-dasharray`, ≈ 600 ms). Bu, sayfanın en değerli kutlama anı. Başarısızlıkta kutlama yok, yalnız sakin gösterim.
- **Boş durum:** `EmptyState` iyi ("Henüz kapanmış gün kaydı yok", satır 33-36). Bir ikon (kilit/zincir) eklenebilir.
- **Yükleme:** 4 kartlık iskelet (397).

**Mikro-metin (ux-copy)**
- **P2** "Blokzincir mantığı ile çalışan ekleme-only defter" (satır ~391): "ekleme-only" Türkçe-İngilizce karışım. Öneri: "yalnızca eklenebilen defter".
- **P2** Makbuz doğrulama notu iki yerde birebir aynı ("Makbuz size ait işlem ayrıntısı içerir; paylaşırsanız görünür", satır 122 ve WalletPage.tsx:361). Cümle belirsiz. Öneri: "Makbuz işlem ayrıntılarınızı içerir. Paylaştığınız kişi bunları görebilir."
- **P2** `<option>` metni `#12 · 2026-12-18 · EARN (…) · Mühürlü` (satır ~443). `item.type` ham İngilizce kod olarak görünüyor (EARN/REDEEM). `EVENT_TYPE_LABELS` (Wallet) ile Türkçeleştirin: "Kazanım".
- **P3** "Zincir Ucu / Olay Sayısı" (satır 255) teknik. Öneri: "Toplam kayıt".
- **P3** "Kazanılan / Harcanan" tek hücrede "12 / 4" (satır 99-103). Etiket ile değer okunmuyor. İkiye bölün.
- **P3** Doğrulama düğmesi "Makbuzu Doğrula" iyi. Başlık "Makbuz Doğrula" ile aynı eylem iki kez yazıldı (başlık fiil, düğme fiil). Kabul edilebilir.
- **P2** Yer tutucu JSON (satır ~464) yaklaşık 170 karakter. 375 px'te kırpılır. Kısaltın: `{"eventId": "…"}`. Ya da "Makbuz JSON'unu buraya yapıştırın" yazın.

**Erişilebilirlik**
- **P1** `text-ink/65` kontrastı 4.08 (geçmez): satır 51 (gün tarihi), 81, 87, 93, 99 (dört etiket).
- **P1** Hata durumu: `verifyError` form üstünde `role="alert"` ile iyi. Ama JSON alanı `aria-invalid`/`aria-describedby` taşımıyor (satır ~458-466).
- **P2** Textarea `focus:outline-none` + halka `ring-brand/20`. Halka %20 opaklık, kontrastı 3:1 altında (WCAG 1.4.11). Global `:focus-visible` varsa `focus:` ile ezilebilir. Kontrol edin; `focus:outline-none` kaldırılsın.
- **P2** Kök kısaltması (`shortenHash`) `title` ile tam değer veriyor (satır 58-60). `title` dokunmatik ve klavyede çalışmaz. Tam hash kopyala düğmesinde var, bu yeterli.
- **P3** Doğrulama sonucu geldiğinde odak ve duyuru yok. `ReceiptVerificationSteps` kapsayıcısına `role="status"` ekleyin ya da sonuca odak taşıyın.

## A2. /cuzdan (WalletPage.tsx)

**İlk izlenim:** Seviye kartı güçlü bir başlangıç, ama bütün sayılar sabit ve ilerleme çubuğu "ölü". Burası "oyunlaştırma" için en uygun sayfa.

**Hiyerarşi ve boşluk**
- **P2** `LoyaltyCard` içinde üç büyük sayı (`text-3xl`, satır 148-165) eşit ağırlıkta. Bakiye (kahraman sayı) ayrıştırılmalı: bakiye `text-5xl`, diğer ikisi `text-2xl`.
- **P2** Seviye rozeti iki kez yazıyor: "FIDAN" rozeti ve "Fidan Seviyesi" başlığı (94-99). Tekrar. Rozeti kaldırın ya da başlığı "Fidan" yapın.
- **P3** İki eylem düğmesi ("Ödül Mağazası", "Etki Özeti") kartın sağ üstünde. 375 px'te alta kayıyor ama `flex-wrap` ile düzgün.

**Tutarsızlıklar**
- **P2** `/vatandas` bağlantısı "Etki Özeti" (satır 111), oysa sayfa başlığı "Hoş geldin"-tipi dashboard. Ad tutarsız.
- **P3** `LimitBar`'da dolu çubuk `bg-danger` (satır 198). Sınıra ulaşmak "hata" değil, bilgi. Kırmızı yerine amber/nötr kullanın; kırmızı kaygı yaratır.

**İlgi artırma fırsatları**
- **Seviye halkası:** `LevelIcon` yanında dairesel ilerleme halkası (SVG `stroke-dasharray`). Sayfa açılışında 0'dan `pct`'e dolsun (900 ms). Halka içinde seviye ikonu. Seviye adımları Fidan → Filiz → Ağaç → Orman noktaları halkanın altında.
- **İlerleme çubuğu dolarak gelsin** (satır 140): şimdi `transition-all` var ama başlangıç genişliği zaten son değer, yani animasyon hiç oynamaz. Mount'ta `width: 0` ile başlayıp bir kare sonra `pct`'e geçin. `LimitBar` (198) için aynı.
- **Count-up:** `balance` (148), `verifiedKg` (156), `expiringPoints` (164).
- **Liste reveal:** makbuz satırları (`ReceiptRow`, 237) ve harcama kartları (416).
- **Kutlama:** Yeni seviyeye geçildiğinde (önceki ziyaretteki seviye `localStorage`'da tutulursa) kısa yaprak/konfeti. Not: seviye hesaplaması sunucudan geliyor, yalnız "değişti mi" karşılaştırması istemcide olur. Bu karar yeni bir özellik, ADR gerektirebilir. P3.
- **Boş durumlar:** "Henüz makbuzunuz yok" ve "Henüz harcamanız yok" (365-369, 407-411) metinleri iyi, CTA var. İkon ekleyin.

**Hesap ihlali kontrolü (brif kuralı: frontend hesap yapmaz)**
- **P2** `pct` istemcide hesaplanıyor: `Math.round(verifiedKg / nextLevelKg * 100)` (satır 77-80) ve `LimitBar` (satır 180). Bu yalnız görsel oran ama kural harfiyen "hesap yok" diyor. Sunucudan `progressPct` istemek ya da bunu açıkça "yalnız çubuk genişliği" diye belgelemek gerekir. Rapor edilen karar: kullanıcıya sorulmalı.
- **P2** Aynısı DepositPage.tsx:53-54 (`estimatePoints`) için geçerli: puan tahmini istemcide. Etiket "TAHMİNİ" ve açıklama var, ama kural ihlaline en yakın yer burası.

**Mikro-metin**
- **P2** "Ömür Boyu Doğrulanmış" (155) / "Seviye yalnızca doğrulanmış kg eşiğine göredir" (159). Cümle ağır. Öneri: "Seviyen yalnızca doğrulanmış kg ile belirlenir."
- **P2** "30 Gün İçinde Dolacak Puan" (163) iyi, ama sıfır olduğunda "Yakında süresi dolacak puan yok." (170) sıcak değil. Öneri: "Süresi dolacak puanın yok."
- **P3** "Sınıra ulaşıldı; yeni teslimler puan kazandırmaz." (201) kasvetli. Öneri: "Bu dönemin puan sınırı doldu. Teslimlerin iklim etkisine yine de sayılır."
- **P3** "Doğrula" rozet düğmesi (265) tek başına belirsiz. Ekran okuyucu 20 kez "Doğrula" okur. `aria-label={`Makbuz #${item.seq} doğrula`}` ekleyin.
- **P3** "Daha fazla göster" (387) yerine "10 makbuz daha göster".

**Erişilebilirlik**
- **P1** `text-ink/65` satır 243 (makbuz no).
- **P1** `role="progressbar"` değerleri `aria-valuenow={loyalty.verifiedKg}` ama `aria-valuemax={nextLevelKg ?? verifiedKg}` (137): en üst seviyede max = now olur, tutarlı. `aria-valuetext` yok. Ekleyin: "Ağaç seviyesine 12 kg kaldı".
- **P2** "Doğrula" bağlantısı (261-266) ≈ 28 px yükseklik.
- **P2** Sol sütundaki bağlantılar yalnız altı çizili ve `text-xs` (352, 401). Dokunma hedefi küçük.

## A3. /magaza (StorePage.tsx)

**İlk izlenim:** Düzgün, ama kart ızgarası "katalog" gibi. Bakiye kutusu sağ üstte güzel (282-287), ama alışverişin duygusu eksik.

**Hiyerarşi**
- **P2** Kart içinde fiyat (`text-2xl brand`, 72) ile düğme yan yana değil, alt alta. Kart yüksekliği eşit değil, `flex-col justify-between` ile hizalanıyor, iyi.
- **P2** "Kullanım Koşulu" notu (291-297) bakiye ile kartların arasında, ilk bakışta ilgi çekiyor. Sayfa altına ya da küçük bir "i" ile açılan metne taşıyın.
- **P1** Başarı durumu (`completed`, 300-345) sayfanın **en üstünde** render ediliyor. Kullanıcı kart ızgarasında aşağıdaydı. Onay penceresi kapanınca başarı kartı ekran dışında kalıyor. Kullanıcı kodu görmeyebilir. Çözüm: `completed` set edilince kartı görünüme kaydırın (`scrollIntoView`, reduced-motion'da `auto`) ve odağı başlığa taşıyın (`tabIndex={-1}`).

**Tutarsızlıklar**
- **P2** Onay penceresi `shadow-xl`, diğer kartlar `--shadow-card`. Yeni gölge tokenı (`--shadow-modal`).
- **P2** `backdrop-blur-xs` + `bg-deep/40` iyi. Açılış animasyonu yok (fade + scale 0.97 → 1, 200 ms).
- **P3** Devre dışı kart `bg-ink/5 text-ink/70`: 4.50, sınırda.

**İlgi artırma fırsatları**
- **Kutlama anı (en önemli):** `completed` kartı (300). Üstte SVG onay işareti çizilsin (çember + tik, ≈ 700 ms), kod `<code>` harf harf belirsin ya da basit fade. Hafif yaprak süzülmesi (6-8 adet, CSS `@keyframes`, 900 ms, `pointer-events-none`, `aria-hidden`). Reduced-motion'da tamamen kapalı.
- **Count-up:** bakiye (284). Harcama sonrası bakiye eski değerden yeniye sayarak insin (görsel geri bildirim).
- **Liste reveal:** teklif kartları (360), 60 ms kademe.
- **Hover kalkma:** `StoreOfferCard` (42): `hover:-translate-y-0.5 hover:shadow-lg`, 200 ms. Şu an yalnız `transition` var, hover stili yok.
- **Yetersiz bakiye:** kartta küçük ilerleme çubuğu "bakiyen / fiyat" (hedefe ne kadar kaldı). Hesap sunucu değeri üzerinden yapılır ama oran yine istemcide. P3, karar gerek.
- **Boş durum:** "Şu an aktif teklif yok" (353-356) iyi; ikon ekleyin.

**Mikro-metin**
- **P1** Düğme etiketi "Kullan" (92). Puan harcamak "kullanmak" ile anlatılıyor, belirsiz (ödülü mü kullanıyor?). Öneri: "Puanla Al". "Kullan (Yetersiz bakiye)" (91) daha da kötü: düğme **etkin** ve tıklanınca pencere açılıyor (disabled yalnız `unavailable` için, satır 82). Yetersiz bakiyede ya düğmeyi devre dışı bırakın ya da "Puanın yetmiyor · 120 puan eksik" yazın. Hesaplama sunucu bakiyesine göre, istemci farkı gösterir (P2 karar).
- **P2** Onay penceresi düğmesi "{N} WP ile Onayla" (415). İyi ve net. "Vazgeç" iyi.
- **P2** "Puanlar nakde çevrilmez ve işlem sonrası iade edilmez." (391) iyi ama pencere başlığında "Onay" yok. Başlık yalnız teklif adı. Başlığı "Bu ödülü almak istiyor musun?" yapın, teklif adı alt satırda.
- **P3** "Harcama Tamamlandı" (307) → "Kodun hazır". Daha sıcak.
- **P3** "Yetersiz bakiye, stok tükendi veya işlem çakışması oluştu." (21): üç farklı nedeni tek cümlede veriyor. Sunucu kodundan ayrıştırın.

**Erişilebilirlik**
- **P1** `completed` bölümü `role="status"` ile birlikte DOM'a içerik dolu hâlde ekleniyor. Canlı bölgeler genelde boş eklenip sonra doldurulunca duyurulur. Duyuru güvenilmez. Çözüm: boş `role="status"` kapsayıcıyı kalıcı tutup içeriği doldurun, ya da odağı taşıyın.
- **P2** Diyalog: `aria-describedby` yok (açıklama paragrafı bağlanmalı). Arka plan `inert` değil, odak tuzağı elle yapılmış (iyi, korunmalı: brif de bunu istiyor). Arka plana kaydırma kilidi yok (`overflow-hidden` body).
- **P2** Odak tuzağı `FOCUSABLE` seçicisi `[tabindex]:not([tabindex="-1"])` kullanıyor. Düzgün. Pencere açıldığında odak "Onayla" düğmesine gidiyor (203-212). Geri dönüşlü eylem için sorun değil, ama harcama geri alınamaz: odağın "Vazgeç"e verilmesi daha güvenli. P3, davranış değişikliği olduğu için brif "odak tuzağı bozulmaz" kuralıyla çelişmez ama test id'lerine dikkat.
- **P2** SubscriberField hata mesajı `role="alert"` (164) iyi, `aria-describedby` yardım metnine bağlı (156) ama hata kimliğine bağlı değil.
- **P2** "Kapat" düğmesi (315-321) `px-3.5 py-1.5` küçük hedef.
- **P3** Kart başlıkları `h2`, sayfa başlığı `h1`: doğru.

## A4. /teslim (DepositPage.tsx)

**İlk izlenim:** Net iki sütun: form + geçmiş. Kahraman eylem (teslim oluştur) burada ve en önemli ürün anı. Mevcut hâli işlevsel ama duygusuz.

**Hiyerarşi**
- **P2** Üstteki gıda israfı uyarısı (83-90) formun üstünde tam genişlikte, çok baskın ve her ziyarette görünür. Form içinde, atık türü seçiminin yanında küçük bir not olarak yeniden konumlandırın. (T-24 zorunlu olduğu için kaldırılamaz.)
- **P2** Sayfada üst yazı (eyebrow) yok, diğer sayfalarda var (A-O1 tutarsızlığı): satır 75-80.
- **P3** Geçmiş listesinde başlıkta sayı "Teslim Geçmişim (12)" (195). Gürültü. Sayıyı rozet yapın.

**Tutarsızlıklar**
- **P1** Ağırlık alanı varsayılan olarak **"3"** ile dolu (satır 39). Kullanıcı farkında olmadan 3 kg göndere bilir. Beyan = puan ve doğrulama yükü. Varsayılanı boş bırakın, yer tutucu "Örn. 2,85" zaten var.
- **P2** Alan hatası ayrı `ErrorAlert` ile form başında gösteriliyor (106), alan işaretlenmiyor. `aria-invalid` ve `aria-describedby` ile alana bağlayın, hata alanın altında olsun.

**İlgi artırma fırsatları**
- **Kutlama anı (ürünün çekirdek anı):** `submitSuccess` (107-111). Teslim oluşturulunca: onay işareti çizimi (≈ 600 ms) + kısa metin. Metin çok uzun ve teknik: "Teslim talebi oluşturuldu (3 kg · Meyve Kabuğu). Görevli tartımı bekleniyor." Bölün: büyük "Teslim talebin alındı" + alt satır "Toplama noktasında görevli tartımını bekliyor."
- **Puan önizleme count-up:** `estimatedPointsNormal` (175). Ağırlık değişince eski değerden yeniye 250 ms'lik sayım (kısa, input'a tepki). Brif: yalnız sunucudan gelen değere animasyon. Bu değer istemcide hesaplanıyor (A2 notu). Animasyon yalnız ek bir süs olduğundan, hesabın kendisi sorun.
- **Liste reveal:** `deposits.map` (212). Yeni eklenen ilk kart üstte vurgulu girsin (`@starting-style`, 300 ms, hafif `bg-support` flaşı).
- **Durum geçişi:** `PENDING` → `VERIFIED` değişimi (poll ile) sayfada fark edilmiyor. Rozet geçişinde kısa renk geçişi ve `+N WP` rozeti pop-in. Bu, vatandaşın en çok beklediği an: "doğrulandı!".
- **Boş durum:** "Henüz teslim kaydınız yok" metni "Soldaki formdan" diyor (208). 375 px'te form **üstte**, "soldaki" yanlış. Öneri: "Formu doldurarak ilk teslim talebini oluştur."
- **Yükleme:** form ve liste için iskelet (95).

**Mikro-metin**
- **P2** "Atık Türü" seçeneğinde "(1.2 WP/kg)" (126): "WP" tanımsız kısaltma. Cüzdan ve mağazada "puan" kullanılıyor. Tek terim seçin: "puan/kg".
- **P2** "Tahmini Ağırlık (kg)" (153) etiketi ile "Beyan:" listede ve "Gerçek Ağırlık" operatörde. Terim tutarsız: tahmini/beyan. "Beyan ettiğin ağırlık" seçin.
- **P3** "Teslim Talebi Oluştur" (188) iyi. "Gönderiliyor…" iyi.
- **P3** "TAHMİNİ" rozeti + "Tahmini Puan (Normal kalite)" (171-172): tahmini iki kez söyleniyor.
- **P3** "Önemli Hatırlatma" (87) → "Yenilebilir gıdayı teslim etme".

**Erişilebilirlik**
- **P1** `submitSuccess` `role="status"` ile iyi, ama koşullu mount (A-O4 sorunu: boş canlı bölge yok).
- **P2** `<select>` ve `<input>` yüksekliği `py-2.5` ≈ 40 px. 44'e çıkarın.
- **P2** Rozetler (`StatusBadge`, "Doğrulanan") yalnız renkle ayrışıyorsa 1.4.1 ihlali. Badges.tsx'te metin var, iyi. Kontrol edildi: etiket metni mevcut.
- **P3** `weightError` ilk submit'ten sonra input değişince kalıyor (temizlenmiyor): `setWeightError` yalnız submit'te güncelleniyor (59).

## A5. /kurum (OrgPage.tsx)

**İlk izlenim:** Çok yoğun: kurum sekmeleri, panel, davet, iki form aynı sayfada. Kullanıcı "ne yapacağım" sorusunda kalıyor. İlk kez gelen için çok parça var.

**Hiyerarşi**
- **P1** Üyeliği olmayan kullanıcıda boş durum (315-318) ardından hemen iki form geliyor. Doğru. Ama üyeliği olan kullanıcı için formlar panelin altına itiliyor ve "yeni kurum oluştur" ikincil işlevi birincil kadar görünür. Formları katlanır "Başka bir kuruma katıl / yeni kurum oluştur" bölümüne alın.
- **P2** Panelde dört sayı kartı + gizlilik uyarısı + liderlik tablosu. Sıralama başlığı (148) gizlilik eşiğinde başlık kalıyor, altı boş (154). Eşik altındayken başlığı gizleyin ya da aynı kutuyu gösterin (111-114 kutusu zaten var, tekrar etmesin).
- **P2** Üst başlıkta kurum adı `h2` (89), sayfa `h1` "Kurumlarım". Doğru.

**Tutarsızlıklar**
- **P2** Metrik kartları `rounded-2xl p-4` (117), sayfanın diğer kartları `--radius-card` `p-5/6`. İç içe kart olduğu için kabul edilebilir ama StatCard bileşenini yeniden kullanın (tekrarı azaltır).
- **P2** `role="tablist"` (321) sekmeleri `role="tab"` ama `tabpanel`, `aria-controls` ve ok tuşu gezintisi yok. Yanlış ARIA, ekran okuyucuya yalan söylüyor. Ya düz düğme grubu (`aria-pressed`) ya da tam sekme deseni.
- **P3** Kurum yöneticisi etiketi kodda "ORG_ADMIN" (375): "Kurum Yöneticisi (ORG_ADMIN)" kullanıcıya teknik kod gösteriyor. Parantezi kaldırın.

**İlgi artırma fırsatları**
- **Count-up** dört metrik (120, 126, 132, 138).
- **Liderlik tablosu reveal:** satırlar 60 ms kademeyle, ilk 3 satır için madalya renkli sıra rozeti (altın/gümüş/bronz yerine marka yeşilinin tonları, kontrasta dikkat).
- **Kutlama:** kurum oluşturma/katılma başarısı (380, 442): şu an küçük düz kutu. Katılma anında kısa onay çizimi + "Hoş geldin" mesajı. P2.
- **Davet kodu:** `OrgInviteBanner` (13-51) "yalnızca bir kez gösterilir" uyarısı kritik. Kod göründüğünde kısa vurgu (kenarlık nabzı, 2 tur) ve kopyalama sonrası "Kopyalandı" geri bildirimi zaten var (CopyButton).
- **Boş durum:** iyi, ikon yok.
- **Yükleme:** iskelet.

**Mikro-metin**
- **P2** "Kurumu oluşturduğunuzda otomatik olarak Kurum Yöneticisi (ORG_ADMIN) olursunuz." (375) → "Kurumu oluşturan kişi yönetici olur."
- **P2** "Gizlilik eşiği: 5'ten az aktif üye olduğu için üye sıralaması gösterilmiyor." (113) iyi ama "5'ten" sabit. Kaynak: `ORG_PRIVACY_MIN_MEMBERS` sabiti var (55). Metni sabitten üretin.
- **P3** Sekme etiketi "Kurum adı · Kampüs (12.10.2026)" (337-339) tarih (katılma tarihi) bağlamsız, 375 px'te taşar. Tarihi kaldırın.
- **P3** "Davet Kodu Üret" → "Davet kodu oluştur".

**Erişilebilirlik**
- **P1** Yanlış `tablist` deseni (yukarıda).
- **P2** `createSuccess`/`joinSuccess` canlı bölgeleri koşullu mount.
- **P2** Davet kodu `<code>` `text-lg font-mono`, iyi. "Kapat" düğmesi küçük hedef (37).
- **P2** `minLength={2}` gibi doğal doğrulama `noValidate` olmadan tarayıcı balonu gösterir: tarayıcı balonları dil ayarına göre Türkçe, ama biçim tutarsız. Diğer sayfalar (`DepositPage`) `noValidate` + kendi hata metni kullanıyor. Tek desen seçin.

## A6. /hesabim (AccountPage.tsx)

**İlk izlenim:** Sade, doğru. Tehlikeli eylem (silme) kırmızı kenarlıkla ayrılmış, iyi. Profil bölümü çok boş: yalnız ad, e-posta ve üç bağlantı.

**Hiyerarşi**
- **P2** Profil kartı ile silme kartı aynı görsel ağırlıkta. Silme bölümü sayfanın sonunda ama `p-8` ile aynı büyüklükte. Silme bölümünü daha sessiz yapın: katlanır "Tehlikeli bölge", kırmızı yalnız onay aşamasında.
- **P3** Profil bölümüne avatar/baş harf dairesi (marka yeşili) eklenirse sayfa daha sıcak olur.

**Tutarsızlıklar**
- **P3** Bağlantı düğmeleri `text-xs` (125-146) ama diğer sayfalarda aynı tür bağlantılar `text-sm`. Hedef küçük.

**İlgi artırma fırsatları**
- **Seviye özeti:** profilin altında seviye rozeti + toplam doğrulanmış kg (sunucudan, `/cuzdan` verisi). Hesap ekranını "ben ne yaptım" hâline getirir. P3, yeni veri çağrısı gerektirir.
- **Silme tamamlandığında:** nazik veda mesajı ve ana sayfaya geçiş (şu an doğrudan `navigate('/')`, 98). Kısa "Hesabın silindi" bildirimi (toast) eklenebilir. P3.
- **Reveal:** iki kart 80 ms kademeyle.

**Mikro-metin**
- **P1** "Devam etmek için büyük harfle SIL yazın" (47): Türkçe'de "SİL" (noktalı İ) beklenir; "SIL" yazmak Türkçe klavyede zahmetli ve kullanıcıyı yanıltabilir. Karşılaştırma `'SIL'` (22, 95). Hem "SIL" hem "SİL" kabul edin (büyük/küçük harf duyarsız, `toLocaleUpperCase('tr')`). Sunucu sözleşmesi `confirm: 'SIL'` gönderiyor (97), yalnız istemci doğrulaması esnetilir.
- **P2** "Verilerimi Kalıcı Olarak Sil" (65) iyi, net. "Dikkat — bu işlem geri alınamaz." iyi. Ama sonuçlar tek paragrafta ("adınız, e-posta…, kripto-parçalama…") okunması zor. Madde işaretli kısa liste yapın.
- **P3** "kripto-parçalama" (38) jargon. Yanına kısa açıklama: "(geri döndürülemez anahtar silme)".
- **P3** "KVKK md. 7 · Silme Hakkı" üst yazısı (30) iyi.

**Erişilebilirlik**
- **P2** Silme düğmesi `disabled` iken `opacity-4x`: beyaz/kırmızı kontrast düşer. Etkin değil, WCAG muaf ama neden devre dışı olduğu belirtilmemiş. Alan altına "SIL yazınca etkinleşir" ipucu (aria-describedby).
- **P2** `danger` metni `danger/5` zeminde 4.47: sınırda (36).
- **P3** Hata `ErrorAlert` (43) iyi.

---

# GRUP B: diğer sayfalar

## B1. /giris (AuthPage.tsx)

**İlk izlenim:** Temiz, merkezde tek kart, logo ve slogan. Ama iki ayrı sekme sırası (Bireysel/Kurumsal ve Giriş/Kayıt) üst üste. Bir bakışta hangisi ne belli değil.

**Hiyerarşi**
- **P1** İki `tablist` üst üste (102-171). İlk hedef: giriş yap. Seçim yükü yüksek: 4 sekme durumu. Öneri: Bireysel/Kurumsal'ı tek satırlı küçük bir bağlantıya indirin ("Kurum musunuz? Kurumsal giriş"), ana sekme yalnız Giriş/Kayıt olsun.
- **P2** Demo hesapları kutusu (357-381) formun altında. Jüri demosu için bu **en çok kullanılan yol**. Mobilde sayfa kaydırılmadan görünmeyebilir. Demo modunda bu kutuyu formdan önce gösterin (ya da üstte, tek satır "Hızlı demo girişi").
- **P3** Slogan "Bugünün atıkları, yarının enerjisi." (97) küçük ve soluk. Marka sesi için bir kademe büyütün.

**Tutarsızlıklar**
- **P2** İki sekme grubunun stili farklı: biri dolgulu hap (`rounded-full bg-brand`), diğeri `rounded-xl bg-support`. Tek tür seçin.
- **P2** Girdi alanları 40 px, düğme 44 px (`py-3`). Girdileri 44'e çıkarın.

**İlgi artırma fırsatları**
- **Giriş başarısı:** `navigate` anında oluyor. 300 ms'lik "hoş geldin" geçişi gerekmez; View Transitions ile sayfa fade'i yeterli.
- **Kayıt başarısı (kurumsal, 176-184):** hesap oluşturuldu mesajı düz kutu. Onay işareti çizimi.
- **Form geçişi:** sekme değişince alanlar anlık değişiyor. `@starting-style` ile 180 ms fade/yükseklik geçişi.
- **Parola göster/gizle** düğmesi yok (P2, hem ilgi hem erişilebilirlik).
- **Parola gücü** çubuğu (yalnız görsel yardım, hesap yok değil: uzunluk gibi basit kural istemcide; dikkat, kural "frontend hesap yapmaz" skor/puan hesabıyla ilgili, parola kuralı farklı). P3.

**Mikro-metin**
- **P1** Kurumsal kayıt iki adımlı akış tek forma sıkıştırılmış: önce hesap, sonra kurum (58-67). İlk adım başarılı, ikincisi hata verirse kullanıcı "Hesabınız oluşturuldu" kutusunu görüyor (176-183) ama form alanları gizli (`!(tab === 'register' && accountCreated)`, 205). Doğru mantık, ama metin "Kurum bilgilerinizi düzeltip tekrar gönderebilir" yalnız kurum alanları kaldığını anlatmıyor. Öneri: "Hesabın hazır. Kurum adımı tamamlanmadı; bilgileri düzeltip yeniden dene."
- **P2** Yer tutucu "Örn. BELEDIYE2026" (321) gerçek bir kod gibi duruyor, kullanıcı bunu deneyebilir. "Davet kodunu yapıştır" yazın.
- **P2** "Vatandaş Hesabı Oluştur" (352) vs sekme "Kayıt Ol": biri "vatandaş", biri genel. "Hesap Oluştur" yeterli.
- **P2** "Kurum Adımı" lejandı (248) → "Kurumun". Radyo etiketleri "Kurum oluştur" / "Kodla katıl": iyi ama "Kodla katıl" → "Davet koduyla katıl".
- **P3** "Hızlı Demo Hesapları" (360) iyi, ama e-posta adresi görünüyor (376): demo olduğu için sorun yok.
- **P3** "İşleniyor…" (345) → "Giriş yapılıyor…" / "Hesap oluşturuluyor…" (duruma göre).
- **P2** Hata: `ApiError.message` doğrudan gösteriliyor (70). Yanlış parola mesajı sunucudan; ton sahipsiz. Önerilen: "E-posta veya parola hatalı. Tekrar dene."

**Erişilebilirlik**
- **P1** İki `tablist`, `tabpanel`/`aria-controls`/ok tuşu yok (yanlış ARIA, A5 ile aynı). Ayrıca sekme düğmeleri `py-2 text-xs` ≈ 32 px, 44 px altı.
- **P1** Giriş hatasında odak hataya taşınmıyor; `role="alert"` var, bu tek başına duyuru yapar. Ama alanlarda `aria-invalid` yok.
- **P2** Radyo seçenekleri `label` ile sarılı, hedef `py-2 text-xs` ≈ 36 px.
- **P2** `autoComplete`: ad alanı yok (`name`), e-postada var, parolada doğru. Ad için `autoComplete="name"` ekleyin.
- **P2** Seçili sekme yalnız renk farkıyla (bg-support/text-brand) ayrışıyor; `aria-selected` var, görsel kontrast 1.4.11 sınırında. Alt çizgi ya da kalın metin ekleyin.

## B2. /kvkk (KvkkPage.tsx)

**İlk izlenim:** Uzun düz metin, okunaklı (`max-w-3xl`, `leading-relaxed`). İşlevsel.

- **P2** Uzun hukuk metni tek kolon ve tek kart. İçindekiler yok (4 bölüm olduğu için hâlâ kabul edilebilir). Sticky küçük başlık listesi ya da bölümleri katlanır yapın, 375 px'te çok uzun.
- **P1** "Verilerimi sil" bağlantısı **kırmızı dolgu** (83): sayfanın en baskın eylemi bu, oysa kullanıcı yalnız okumaya gelmiş. Kırmızıyı ikincil/çerçeveli yapın; birincil eylem "Şeffaflık defterini incele" ya da hiç eylem olmamalı. Yanlış tıklamayı önler (yine de bu bir bağlantı, silme sayfasına götürüyor, onay orada).
- **P2** Üç buton `inline-flex` ve altlarında boşluk eşit değil (`pt-2`): hizalı.
- **P2** Satır 76-78 "Bu metin yarışma demosu için hazırlanmış bir taslaktır ve hukuki incelemeden geçmemiştir" doğru ve zorunlu bir uyarı, ama sayfanın **sonunda** küçük. Üste, başlığın altına taşıyın (kesin uyum iddiası yok kuralını güçlendirir).
- **Metin:** "kesin olarak ayırır" (17) ifadesi "kesin" kelimesiyle güçlü bir iddia gibi okunabilir. Brif: "kesin KVKK uygunluk iddiası yok". Burada KVKK uygunluğu değil, mimari ayrım anlatılıyor. Yine de "kesin olarak" yerine "ayrı tutar" yazın. P2.
- **P3** `text-ink/70` (11) 4.70 beyazda geçer.
- **İlgi:** Burada animasyon gereksiz (belge sayfası), yalnız bölüm başlıklarında hafif reveal yeterli. Yapmayın.
- **Erişilebilirlik P3:** Bölümler `<section>` ama `aria-labelledby` yok, başlıklar `h2` olduğu için gezinme yine çalışır.

## B3. /durum (StatusPage.tsx)

**İlk izlenim:** Teknik panel, geliştirici odaklı. Sunum için "sağlıklı" sinyali görsel olarak zayıf.

- **P1** Sağlık durumu yalnız metin ("Çalışıyor"/"Erişilemiyor", satır 29). Renkli durum noktası (yeşil/kırmızı/gri) ve ikon yok. Renk tek başına yeterli değil, metin zaten var, iyi. Nokta ekleyin ve "Kontrol ediliyor…" iken hafif nabız (reduced-motion'da durur).
- **P2** Etiket "Canlı Backend Durumu (/api/v1/health)" (67): yol kullanıcı için gürültü. Yolu küçük `code` olarak alt satıra alın.
- **P2** Üç `StatCard`, ilki `emphasis` ve `sm:col-span-2`; ikincisi tek başına; üçüncü alt satırda tek kalıyor (grid 2 sütun, 3 kart: 2+1+1). Düzensiz boşluk. Üçüncü karta `sm:col-span-2` ya da 3 sütun yapın.
- **P2** Hata metni "Yerel backend (127.0.0.1:3000) şu an çalışmıyor." (23): sunumda IP ve port göstermek hem bilgi sızdırıyor hem yanlış (backend 3008 bağlı). Sabit port metni kaldırın: "Sunucuya ulaşılamıyor."
- **P2** "Aktif Oturum" kartında `Rol: CITIZEN (e-posta)` (89): ham rol kodu. `RoleBadge` ile Türkçe etiket kullanın.
- **P3** Bu sayfa çok az kullanılır; animasyon: kartlarda reveal yeterli. Count-up uygun değil (metin değerleri).
- **P2** `StatCard` `value` metni `loading` iken "Kontrol ediliyor…" ama canlı bölge yok: `aria-live="polite"` ekleyin.

## B4. Görevli (operator): OperatorPage.tsx

**İlk izlenim:** İş odaklı, doğru. 3 sn'lik yoklama (poll) ile canlı çalışıyor. Bu sayfada süs yerine **hız ve hata azaltma** önemli.

**Hiyerarşi ve boşluk**
- **P1** Eylem hataları (`actionError`, 197) ve başarı (`actionSuccess`, 189-196) sayfanın **en üstünde**; doğrulama formu ise listenin ortasında bir kartın içinde. Liste uzunsa kullanıcı hatayı göremez. Hata ve başarıyı formun yanında (kartın içinde) gösterin. Başarı mesajı kapanmıyor, bir sonraki eyleme kadar kalıyor; 5 sn sonra solsun ya da kapat düğmesi olsun.
- **P2** Doğrulama formu kartın içinde "açılıyor" ama odak formun ilk alanına taşınmıyor (`openVerify`, 63-79). Klavye ve ekran okuyucu kullanıcısı formun açıldığını fark etmez. `weight-${id}` alanına odak taşıyın (reduced-motion'dan bağımsız, davranış).
- **P2** Filtre düğmeleri (164-186) ≈ 28 px, `role="group"` ama `aria-pressed` yok. Aktif durum yalnız renk. Ekleyin.

**Tutarsızlıklar**
- **P2** Girdiler burada `rounded-xl py-2`, `focus:border-brand focus:outline-none` (halka yok, yalnız kenarlık rengi, 288, 300, 316, 336, 352). Diğer sayfalarda `rounded-2xl` + `ring`. Tutarsız ve odak göstergesi zayıf (kenarlık rengi 3:1'e güvenilmez). Global `:focus-visible` halkası varsa `focus:outline-none` onu ezer. Kaldırın.
- **P3** "Reddi Onayla (0 WP)" (400) iyi ama "WP" kısaltması tutarsız (A4).

**İlgi (verimlilik) fırsatları**
- **Yeni kayıt geldiğinde:** liste yoklamayla yenileniyor, yeni kart sessizce beliriyor. Üstte kısa "1 yeni teslim" bildirimi ve yeni kartta 2 sn'lik vurgu (kenarlık). Bu sayfa için reveal yok; liste sürekli değişiyor, gereksiz hareket ve yoklama ile çakışır.
- **Doğrulama başarısı:** kısa (400 ms) onay çizimi, kartın üzerinde "Doğrulandı · 12 puan". Mevcut `verifiedMessage` (25-31) çok uzun tek satır ("Teslim doğrulandı: 3 kg · 12 WP · önlenen emisyon tahmini …"): parçalara bölün.
- **Boş durum:** "Bu filtrede teslim kaydı yok" (204): "Bekleyenler" filtresinde ise "Hepsi tamam, bekleyen teslim yok" gibi olumlu mesaj (filtreye göre farklı metin). P2.
- **Yükleme:** yoklamada `loading` yalnız ilk yüklemede olmalı. Kontrol: `createResource` her yenilemede `loading: true` yapmıyorsa sorun yok; yapıyorsa 3 sn'de bir iskelet yanıp söner. P1, `services/resource.ts` doğrulanmalı (bu rapor için okunmadı).

**Mikro-metin**
- **P2** "Tartıdan al (ESP32)" (266): donanım adı kullanıcıya gösteriliyor. "Tartıdan oku". Seçenekler "Görevli tartımı (MANUAL)", "ESP32 tartı (SCALE)", "Simülasyon (SIMULATED · DEMO)" (318-320): ham enum kodları parantez içinde. Kodları kaldırın.
- **P2** "İnceleme notu (8 kg üstü teslim için zorunlu, en az 10 karakter)" (343) iyi ama etiket çok uzun: yardımcı metne taşıyın.
- **P2** "Onayla ve Doğrula" (364) tek eylem için iki fiil. "Doğrula".
- **P3** "Kayıt: `id`" (224) uzun UUID; kısaltıp kopyala ekleyin.
- **P3** Kalite seçeneği "İyi (×1,2)": katsayı arayüzde yazılı; katsayı `config`'ten gelmeli (kodda sabit metin, `docs` kuralı "katsayılar koda sabit yazılmaz"). Bu metin 302-304'te sabit. P2, sunucudan alınmalı.

**Erişilebilirlik**
- **P1** Girdi odak göstergesi zayıf (yukarıda).
- **P1** Reddet formu etiketi kırmızı (`text-danger`, 381): 4.83 beyazda, `danger/5` zeminde 4.47 (sınırda).
- **P2** Hata mesajı formdan uzakta (yukarıda); alanlar `aria-invalid`/`aria-describedby` taşımıyor.
- **P2** Düğmeler `py-2` ≈ 36 px.
- **P2** Poll yenilemesi açık formu bozmuyor (taslak `useState`'te), iyi. Ama liste yeniden render olurken odak kaybı olmamalı: `key={d.id}` sabit, iyi.

## B5. Yönetici (admin): AdminDashboardPage.tsx

**İlk izlenim:** En "dashboard" benzeri sayfa; temiz kartlar ve çubuk grafik. Ana metrik vurgusu (`emphasis`) doğru.

**Hiyerarşi**
- **P2** `StatCard` ızgarası `lg:grid-cols-4` iken ilk kart `sm:col-span-2`: 5 kart (2+1+1+1+1) → ikinci satırda tek kart yetim kalıyor (24-65). 4 sütunda: 2+1+1 = 4 (1. satır), 1+1 = 2 (2. satır, 2 boş). Düzeni `Bekleyen` ve `Kullanıcı`'yı birlikte genişleterek tamamlayın.
- **P2** "ANA İKLİM METRİĞİ" rozeti büyük harf ve yeşil üzerine beyaz kutuda (30-33): iyi, ama `text-xs` ≈ 12 px.
- **P3** Metodoloji kutusu (129-133) altta `text-xs`: önemli sınırlama notu soluk. Bir kademe büyütün, `text-ink/80` korunsun.

**Tutarsızlıklar**
- **P2** Grafik renkleri: çubuk `brand`, ızgara `support` (çok açık, neredeyse görünmez), eksen metni `ink` 12 px. Izgara çizgileri kontrast olarak dekoratif, sorun değil. Çubuk üstü etiketi yok; okuma için tabloya bağımlı (tablo var, iyi, erişilebilir alternatif).
- **P3** `Tooltip` stili yuvarlak, ama imleç dışı kullanımda (dokunmatik) çıkmıyor. Tablo bunu telafi ediyor.

**İlgi artırma fırsatları**
- **Count-up:** dört sayısal kart (28, 39, 45, 56, 62). `userCount` ve `pendingCount` metin olarak veriliyor (`String(...)`); sayıyı sayarak göstermek için `StatCard`'a sayısal bir `countTo` desteği gerekir.
- **Grafik:** çubuklar alttan yukarı büyüyerek gelsin (`Bar isAnimationActive`, recharts varsayılanı açık; süre 600-800 ms, `animationDuration`). Reduced-motion'da `isAnimationActive={false}` (recharts CSS değil JS ile animasyon yaptığı için global `@media` kuralı onu **kapatmaz**; `useReducedMotion` kancasıyla koşullayın). P1: brif "tüm hareket kapanır" diyor.
- **Liste reveal:** kartlar 60 ms kademe.
- **Boş durum:** iyi, ikon ekleyin.

**Mikro-metin**
- **P2** "Kayıtlı Kullanıcı" ipucu "Sistemdeki kayıtlı vatandaş/kullanıcı sayısı" (57): "vatandaş/kullanıcı" tereddüdü. "Kayıtlı hesap sayısı" yeterli.
- **P2** "Doğrulanmış Toplam Atık" ipucu "Reddedilen ve bekleyen kayıtlar hariçtir." iyi.
- **P3** "Verileri Yenile" (159): iyi.
- **P3** "Yalnızca doğrulanmış (VERIFIED) organik atık…" (150): ham enum parantezde, kaldırın.

**Erişilebilirlik**
- **P2** Grafik `aria` etiketi yok. `ResponsiveContainer` etrafına `role="img"` + `aria-label` ("Atık türüne göre doğrulanmış kg çubuk grafiği; tablo aşağıda") ya da grafiği `aria-hidden` yapıp tabloyu birincil verin.
- **P2** Çubuk rengi `brand` beyaz zeminde 7.2+ iyi.
- **P3** Tabloda `scope="col"` yok (`th`): ekleyin.

## B6. Vatandaş paneli (eski sayfa): CitizenDashboardPage.tsx (`/vatandas`)

**İlk izlenim:** Yoğun ama düzgün. İlk ekranın asıl vaadi (iklim katkım) `ImpactSummary` ile veriliyor.

**Hiyerarşi**
- **P1** İlk `StatCard` (`emphasis`) ve diğer kartlar aynı kutu stilinde; "ANA İKLİM METRİĞİ" vurgulansa da sayı boyutu eşit görünüyor. Kahraman sayı `text-5xl` olmalı, diğerleri `text-2xl`. Bu, sayfanın "ilgi" anının merkezi.
- **P2** Üstte iki düğme: "Cüzdan ve Makbuzlar" (ikincil) ve "+ Yeni Teslim Oluştur" (birincil). Doğru hiyerarşi. "+" işareti metin içinde; ikon olarak çizin.
- **P2** "Yöntem ve Sınırlama Notu" kartı `lg:col-span-3`, 4 sütunda 3 yer kaplıyor, yanında boşluk (214). Düzen: kartları 4'e tamamlayın.

**Tutarsızlıklar**
- **P2** "Puan Defteri" listesi `divide-y` tek kart; "Son Teslimlerim" ayrı kartlar. İki farklı liste dili yan yana.
- **P2** Puan hareketi türü "İptal / Düzeltme" (155) işaret `-`: sunucu `tx.amount` negatif gelmezse yanlış işaret basılabilir (`'-'` ön eki istemci ekliyor, 160). Cüzdan sayfasında işaret sunucudan (`formatSignedPoints`). Tutarsız ve riskli: aynı yöntemi kullanın.

**İlgi artırma fırsatları**
- **Count-up** tüm sayı kartlarında.
- **Durum geçişi kutlaması:** 3 sn'lik yoklama (11) ile `PENDING` → `VERIFIED` geçişi yakalanabilir: önceki render'daki durumla karşılaştırıp yalnız bu geçişte kartta kısa onay çizimi + "+N puan" pop-in. İlk yüklemede değil, yalnız geçişte. Ekran okuyucuya `aria-live` ile "Teslimin doğrulandı" duyurusu. Bu, projenin en güçlü kutlama anı. P1 (değer/maliyet en yüksek).
- **Liste reveal** teslim kartları.
- **İklim etkisi mikro-görsel:** CO₂e değeri yanında yaprak sayacı gibi sunucu verisinden türemeyen süs olmasın (hesap kuralı). Yalnız gerçek değer.
- **Boş durum:** "Henüz tesliminiz yok" (101) iyi, CTA var.

**Mikro-metin**
- **P2** "Tümünü gör / yeni oluştur" (95): iki eylem tek bağlantıda. İkiye bölün ya da "Teslim sayfasına git".
- **P2** `ImpactSummary` ipucu "Yalnızca doğrulanmış teslimlerden kazanılır. Puanların parasal değeri yoktur." (194) iyi ve zorunlu.
- **P3** "Puan, önlenen CO₂e ve enerji özeti bu sunucu sürümünde henüz yok" (84) geliştirici dili. Son kullanıcıya "Etki özeti şu an gösterilemiyor" yeterli.
- **P3** "Teslim Doğrulama" / "İptal / Düzeltme" (155) iyi.

**Erişilebilirlik**
- **P2** Poll yenilemesi ekran okuyucuya sürekli duyuru yapmamalı: liste canlı bölge değil, iyi. Yalnız durum geçişi duyurusu eklenecekse tek bir `aria-live="polite"` kapsayıcıda.
- **P2** Linkler `px-5 py-2.5` ≈ 40 px; 44'e tamamlayın.

---

# Çapraz öneriler (kısa)

1. **`Reveal` ve `CountUp` bileşenlerini tüm sayfalarda tek yerden kullanın** (`components/ui`). `CountUp` yalnız sunucu değerini alsın, `null` ise "—" göstersin, `prefers-reduced-motion`'da animasyonsuz son değer (hook'ta `matchMedia` ile; CSS bloğu JS tabanlı sayımı durdurmaz).
2. **Başarı kutlaması tek bileşen:** `SuccessMoment` (SVG onay çizimi + isteğe bağlı yaprak). Kullanım: teslim oluşturuldu (A4), kupon alındı (A3), makbuz doğrulandı (A1), teslim doğrulandı (B6 geçişi), kurum katılımı (A5).
3. **Canlı bölge deseni:** tüm başarı/hata mesajları için kalıcı, boş `role="status"` kapsayıcı. Koşullu mount edilen `role="status"` (A3, A4, A5, B1, B4) güvenilir duyurulmuyor.
4. **Yanlış `role="tablist"`** (A5 Kurum sekmeleri, B1 iki sekme grubu): ya tam sekme deseni ya `aria-pressed` düğme grubu.
5. **Kontrast tokenı:** `text-ink/65` kullanımı yedi yerde (Transparency 51, 81, 87, 93, 99; Wallet 243; Store 84'te `disabled:` varyantı). Hepsini `ink/75`'e çekin.
6. **Dokunma hedefi:** küçük düğme/bağlantı sınıflarına `min-h-11`; girdi ve select 44 px.
7. **Terim sözlüğü:** "WP" / "puan", "beyan" / "tahmini ağırlık", "ESP32", "ORG_ADMIN", "VERIFIED", "EARN" gibi ham kodlar kullanıcıya görünmesin.
8. **Hesap kuralı:** istemcide yapılan yüzde hesapları (Wallet 77-80, 180) ve puan tahmini (Deposit 53-54) brif kuralıyla çelişir. Karar kullanıcıda: ya sunucudan alanlar istenir ya "yalnız görsel oran" diye belgelenir.

# Öncelik özeti

**P1 (kritik, hemen):**
1. Kontrast: `text-ink/65` (4.08:1) 7 yerde, `ink/70` support zeminde sınırda.
2. Mağaza: başarı kartı sayfa üstünde, görünüme kaydırılmıyor ve canlı bölge güvenilmez (StorePage.tsx:300). "Kullan (Yetersiz bakiye)" düğmesi etkin (StorePage.tsx:82, 91).
3. Teslim: ağırlık varsayılan "3" ile dolu (DepositPage.tsx:39).
4. Operatör: hata/başarı mesajı formdan uzakta (OperatorPage.tsx:189-198), form açılınca odak taşınmıyor, 3 sn yoklamada iskelet/yükleme yanıp sönmesi doğrulanmalı.
5. Yanlış `tablist` ve küçük sekme hedefleri (AuthPage.tsx:102-171, OrgPage.tsx:321).
6. Hesap silme: "SIL" onayı Türkçe klavyede "SİL" ile uyuşmuyor (AccountPage.tsx:22, 47, 95).
7. Yönetici grafiği: recharts animasyonu CSS reduced-motion kuralıyla kapanmıyor (AdminDashboardPage.tsx:102).
8. KVKK: kırmızı dolgu "Verilerimi sil" bağlantısı sayfanın en baskın eylemi (KvkkPage.tsx:83).
9. En yüksek ilgi değeri: teslim `PENDING` → `VERIFIED` geçişinde kutlama (CitizenDashboardPage.tsx, yoklama 3 sn).

**P2:** başlık ölçeği ve `p-*` tutarlılığı, iskelet yükleme, dokunma hedefi 44 px, ham enum metinleri, "WP" terimi, `aria-invalid`/`aria-describedby` bağlantıları, odak halkası ezilmesi (`focus:outline-none`), grid yetimleri (Admin, Status), zincir görselleştirmesi (Şeffaflık).

**P3:** ikonlu boş durumlar, avatar, parola gücü, ikincil metin düzeltmeleri.
