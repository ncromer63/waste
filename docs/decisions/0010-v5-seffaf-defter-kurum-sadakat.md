# ADR-0010: V5 — Şeffaf puan defteri (blokzincir mantığı), kurum hesapları ve kapalı devre sadakat

- **Durum:** Önerildi (2026-12-20, A; B ve C onayı bekleniyor; hukuki maddeler avukat görüşüne bağlı)
- **Tarih:** 2026-12-20
- **Karar verenler:** A, B, C
- **Karşılığı:** `MIMARI.md` §14 K-10 · `docs/sprints/V5.md` · araştırma: `waste-management/plan/genisleme-arastirma.md`, taslak: `waste-management/plan/V5-seffaf-defter-kvkk.md`

## Bağlam

Hackathon sürümü (V0–V4, `v0.4.0-rc`) kapandıktan sonra kullanıcı şu genişlemeyi istedi: 100 → 100 bin kullanıcıya ölçek, bireysel ve kurumsal giriş, blokzincir mantığıyla şeffaf ve KVKK'ya uygun kayıt, kişi ve kurumlar için sadakat puanı, puanın indirim kodu / hediye çeki / fatura indirimi gibi faydaya dönüşmesi, gerçek veriyle çalışma.

Kısıtlar (araştırmada doğrulandı veya işaretlendi):
- EDPB Guidelines 02/2025 v2.0: kimlikli, şifreli veya düz hash'li kişisel veri zincire yazılmamalı; anahtarlı/tuzlu hash dahi kişisel veri sayılabilir; izinli zincir tercih edilir; silme hakkı tasarımda çözülmeli; DPIA gerekir.
- KVKK Kurulu'nun blokzincire özel rehberi bulunamadı → AB rehberi ve KVKK md. 7 (silme/yok etme) esas alınır.
- 6493 sayılı Kanun: nakde dönen veya devredilebilen puan elektronik para / ödeme aracı sayılma riski taşır (yorum; avukat görüşü gerekir).
- Doğal gaz faturası indirimi EPDK tarife yetkisinde; atık karşılığı fatura indirimi örneği bulunamadı.
- `MIMARI.md` §4 "yetişmeyecek" listesindeki ödül kataloğu, PostgreSQL ve canlı dağıtım V4'te kodlanmadı; bu ADR onları V5'e alır.

## Seçenekler

1. **Herkese açık blokzincir (Ethereum vb.)** — herkes doğrular; ama işlem ücreti, silinemezlik, kripto algısı ve 6493 riski. **Reddedildi.**
2. **İzinli zincir (Hyperledger Besu / Fabric) hemen** — kurumlar düğüm olur; ama işletme yükü yüksek, partner kurum henüz yok. **Faz 2'ye ertelendi.**
3. **Kendi yalnız-eklenir (append-only) defterimiz + hash zinciri + günlük Merkle kökü yayını + kullanıcı makbuzu** — aynı bütünlük garantisini basit verir; olay biçimi Faz 2'ye taşınabilir. **Seçildi (Faz 1).**

## Karar

### 1. Veri zincir dışında, kanıt defterde
- Kişisel veri (ad, e-posta, parola özeti, teslim ayrıntısı) yalnız uygulama veritabanında.
- Her kullanıcı için rastgele 32 baytlık `user_key` (ayrı tablo).
- Her puan olayı (`EARN`, `REDEEM`, `EXPIRE`, `ADJUST`) için taahhüt: `commitment = HMAC-SHA256(user_key, canonical(olay))`; `canonical` anahtar sırası sabit JSON `{v, eventId, type, grams, points, coefficientVersion, day, nonce}`; kesin zaman yerine UTC günü, 16 baytlık rastgele `nonce` eklenir.
- `ledger_event` tablosu yalnız eklenir: `seq`, `commitment`, `type`, `prev_hash`, `hash = hex(SHA-256(utf8(prevHash + '|' + seq + '|' + type + '|' + commitment)))`, ilk olayda `prevHash` 64 adet `0`. Kullanıcı kimliği bu tabloda tutulmaz; bağ yalnız `point_transaction.ledgerSeq` üzerinden (zincir dışı). Merkle ayrıntısı (sıra, tek sayıda düğüm, tek yaprak) sözleşmedeki `Receipt.proof` tanımıyla aynıdır ve test vektörüyle sabitlenir.
- Her UTC günü için Merkle kökü (`merkle_root`: gün, kök, olay sayısı, son `seq`, son `hash`, yayın zamanı). Kök herkese açık şeffaflık ucundan yayımlanır.

### 2. Makbuz ve doğrulama
- Kullanıcı kendi olayı için makbuz alır: olay alanları + `user_key` ile hesaplanmış taahhüt + Merkle kanıtı + günün kökü.
- Doğrulama istemcide (tarayıcıda) yapılır; makbuz sunucuya geri gönderilmez.
- Şeffaflık sayfası girişsiz: günlük toplamlar (kg, CO₂e, kWh, puan, olay sayısı) + kökler + hash zinciri ucu. Yalnız kapanmış geçmiş günler yayımlanır. **Gizlilik eşiği:** bir günde 5'ten az farklı katılımcı varsa toplamlar ve olay sayısı gizlenir (`suppressed`), kök yine yayımlanır.
- Makbuz, sahibine ait kişisel veri içeren belgedir (işlem ayrıntısı); yalnız sahibine sunulur, arayüz paylaşım uyarısı gösterir.

### 3. Silme hakkı (kripto-parçalama)
- `POST /me/erase`: tek transaction'da hesap verisi anonimleştirilir (ad, e-posta, parola özeti), `user_key` silinir, `point_transaction.ledgerSeq` bağları kesilir, kurum üyelikleri silinir, oturumlar kapatılır. Defterdeki taahhütler kalır; anahtar olmadan yeniden hesaplanamaz. Toplamlar değişmez.
- Bu tasarım hedefi "anonim hâle getirme" ölçütünü (başka verilerle eşleştirilse bile ilişkilendirilememe) karşılamaktır; **uygunluk iddiası avukat görüşü gelene kadar yapılmaz.**
- Başvuru en geç 30 gün içinde sonuçlandırılır (uygulamada anında). Yasal saklama yükümlülüğü olan kayıt (ör. vergi/kampanya) varsa o kısım süresi dolana kadar kısıtlı erişimle saklanır. İmha işlemi kişisiz olarak `AuditLog`'a yazılır ve en az 3 yıl saklanır (KVKK Silme, Yok Etme veya Anonim Hâle Getirme Yönetmeliği).

### 4. Kurum hesapları
- `Organization` (ad, tür: KAMPUS / BELEDIYE / ISLETME / OKUL / APARTMAN, vergi no opsiyonel), `OrganizationMember` (rol: ORG_ADMIN / MEMBER).
- Giriş: aynı oturum altyapısı; arayüzde "Bireysel / Kurumsal" sekmesi. Kurum yöneticisi davet kodu üretir; üye davetle katılır. SSO Faz 2.
- Kurum toplamı (Faz 1) = **güncel** üyelerin, kuruma katılma anından sonra doğrulanmış teslimlerinin toplamı. Teslimde kurum seçimi yoktur; birden çok kuruma üye kişinin teslimi her kurumun panelinde görünür (kurumlar arası toplam alınmaz). Üye ayrılırsa ya da silinirse katkısı panelden düşer. Teslim bazlı kurum ataması Faz 2. Kurum panelinde yalnız toplu ve üye takma adlı sıralama.

### 5. Kapalı devre sadakat
- Puan: WASTE içinde geçerli, **nakde çevrilmez, devredilemez**, son kullanma 12 ay (katsayıdan, `config/coefficients.json` `loyalty`).
- Seviye (rozet): toplam doğrulanmış kg eşiklerine göre (Fidan / Filiz / Ağaç / Orman); hesap engine'de.
- Ödül teklifi (`RewardOffer`): partner kurum, puan bedeli, stok, geçerlilik, tür `DISCOUNT_CODE` (Faz 1). `GIFT_CARD` ve `UTILITY_BILL` türleri V5'te **etkin** (aşağıdaki "Partner kuponu" modeliyle; hukuki görüş ve partner anlaşması pilotta teyit edilecek).
- Harcama (`Redemption`): tek transaction'da bakiye kontrolü + koşullu stok azaltımı (`stock > 0`, etkilenen satır 0 ise 409) + harcama kaydı (`point_transaction` SPEND) + tek kullanımlık kod + `REDEEM` defter olayı. `(userId, idempotencyKey)` benzersiz: aynı anahtar + aynı teklif önceki sonucu döndürür, farklı teklif 409. SQLite'ta yazımlar sıralıdır; PostgreSQL'de transaction `Serializable` yalıtımla koşar.
- Seviye eşikleri (doğrulanmış kg): Fidan 0, Filiz 25, Ağaç 100, Orman 500 (`config/coefficients.json` `loyalty`; ürün kararı).

#### Partner kuponu (V5)
- Puan para değildir; 6493 kapsamında elektronik para/ödeme aracı sayılmaz (varsayım, avukatla teyit edilecek). Harcama sonucu WASTE bir **partner kuponu** üretir; kuponu partner (perakende zinciri / doğal gaz dağıtım şirketi) kendi sisteminde doğrular ve uygular. WASTE nakit ödemez, fatura üzerinde işlem yapmaz.
- GIFT_CARD: kupon kodu + tutar (`faceValueTry`, teklifte tanımlı) + 90 gün geçerlilik. UTILITY_BILL: ek olarak zorunlu `subscriberRef` (6-20 hane rakam). Düz metin hiçbir tabloda/logda/defterde tutulmaz; yalnız HMAC-SHA256 özeti ve son 4 hane maskesi saklanır. HMAC anahtarı `AUTH_SECRET`'tan HKDF ile "subscriber" etiketiyle türetilir (AUTH_SECRET doğrudan kullanılmaz). Hesap silinince özet ve maske temizlenir. Küçük rakam uzayı nedeniyle özet, anahtar sızarsa kaba kuvvetle çözülebilir; bu yüzden anahtar ayrı türetilir ve özet yanıtlara girmez.
- Partner ucu `POST /partner/vouchers/redeem`: kimlik `X-Partner-Key`; DB'de yalnız SHA-256 özeti, karşılaştırma `timingSafeEqual`. `PARTNER_DEMO_KEY` ortamda yoksa uç 503. Kupon tek kullanımlık (koşullu `updateMany`); başka partnerin/bilinmeyen kod 404, kullanılmış 409, süresi dolmuş 410; dakikada 60 istek sınırı. Yanıtta kişisel veri yok (UTILITY_BILL için yalnız maske).
- Demo partner adları "Demo" önekli ve gerçek şirket değildir.

### 6. Ölçek (100 → 100 bin)
- Veritabanı: PostgreSQL (Prisma provider değişimi + `docker-compose.yml`); SQLite yalnız yerel demo/test profili olarak kalabilir (ayrı şema dosyası yerine tek şema + provider ortam değişkeniyle değil, Prisma kısıtı nedeniyle `schema.postgres.prisma` üretimi betikle — uygulama kartında doğrulanacak).
- Uygulama durumsuz (oturum DB'de) → yatay ölçek mümkün. Sayfalı listeler (cursor), indeksler (`deposit(status, pointId)`, `ledger_event(seq)`), Merkle işi günlük toplu.
- Yük testi hedefleri (kart T-118): 100 eşzamanlı kullanıcıda p95 < 300 ms; 10 bin kullanıcı verisiyle liste uçları p95 < 500 ms. 100 bin için tahmini mimari belgeye yazılır, ölçülmeden iddia edilmez.

### 7. Gerçek veri
- Kamu istatistiği (TÜİK belediye atık istatistikleri vb.) `config/public-stats.json` içinde **kaynak, tarih, lisans** alanlarıyla; şeffaflık sayfasında "Türkiye bağlamı" olarak gösterilir. Kaynağı doğrulanmayan sayı girilmez.
- Kullanıcı verisi gerçek pilot kullanımıyla oluşur; demo verisi `isDemo` ile işaretli kalır.

### 8. Kötüye kullanım sınırları (2026-12-20)
- Gerekçe: Türkiye'de Depozito Yönetim Sistemi (DOS) başında bazı kişilerin toplu şişe toplayıp aynı otomata yüzlerce şişe atmaya çalıştığı haberleri var; puanlı sistemler toplu/sahte teslime açıktır. TÜİK 2024: kişi başı 1,09 kg/gün belediye atığı (`config/public-stats.json`); 4 kişilik hanenin organik payı ~2-3 kg/gün. Sınırlar hane gerçekliğine göre konur; üstü puan kazandırmaz.
- Değerler `config/coefficients.json` `limits` altındadır (koda sabit yazılmaz; `coefficientVersion` 2026-12-20.1): kullanıcı başı günde 3 teslim (PENDING + VERIFIED), puanlanan kg için günlük 10 / haftalık 35 / aylık 100. Gün, ISO haftası (pazartesi) ve ay Europe/Istanbul takvimidir (UTC+3, yaz saati yok; ofset `utcOffsetMinutes`).
- Doğrulamada ağırlık kaydı aynen tutulur, CO2e ve enerji gerçek ağırlıktan hesaplanır (şeffaflık); **puan** yalnız `min(doğrulanan, günlük kalan, haftalık kalan, aylık kalan)` kg için verilir. Hesap yalnız `backend/src/engine/limits.engine.ts` içindedir; servis kullanılmış miktarı okur. Hak dolunca teslim VERIFIED kalır, puan 0 olur. Deposit'te `pointedWeightG` ve `capped` (türetilir) gösterilir.
- Tek teslim 8 kg'ı aşarsa görevli `reviewNote` (en az 10 karakter) girmeden doğrulayamaz (422 `REVIEW_NOTE_REQUIRED`); AuditLog'a `DEPOSIT_REVIEW_NOTE` yazılır (kişisel veri yok, not metni Deposit'te).
- Aynı görevli aynı kullanıcının teslimlerini günde 5'ten fazla doğrularsa AuditLog'a `ANOMALY` kaydı düşer; engelleme yoktur.
- Kullanıcı kendi durumunu `GET /me/limits` ile görür.
- Bilinen sınır: sınırlar hesap bazlıdır; birden çok hesap açan kişi hesap başı hakla devam edebilir. Hesap açma doğrulaması (e-posta/kurum) V5 sonrası konudur.

## Sonuçlar

- Olumlu: şeffaflık (değiştirilemezlik kanıtı) kişisel veri ifşa etmeden sağlanır; silme hakkı korunur; Faz 2'ye taşınabilir.
- Olumsuz: tek işletici riski (kök yayını ve ileride izinli zincir ile azaltılır); PostgreSQL işletme yükü; hukuki belirsizlikler.
- Sözleşme `0.1.0 → 0.2.0` (yalnız ekleme): şeffaflık, makbuz, silme, kurum, ödül uçları.

## Avukat görüşü gerekenler
1. Taahhüdün (anahtarlı hash) kişisel veri sayılması; anahtar silmenin yok etme sayılması.
2. Puanın e-para / ödeme aracı sayılma riski (6493): yalnız nakde dönüşme/devir değil, **fon karşılığı ihraç** ve **ihraççı dışındaki kişilerce (partner) kabul** unsurları da değerlendirilecek. Faz 1 modelinde kullanıcıdan fon alınmaz; partner indirimi partnerin kendi kampanyasıdır ve WASTE partnere para ödemez (varsayım; sözleşmeyle teyit edilecek).
3. Kampanya mevzuatı, KDV, gelir vergisi / stopaj.
4. Hediye çeki ve doğal gaz faturası mahsubu (EPDK, dağıtım şirketi).
5. Kurumlarla ortak veri sorumluluğu sözleşmesi, aydınlatma metni, VERBİS, DPIA.

- V5 guvenlik duzeltmesi: olay gunu/zamani yazim saatinden alinir (seed dahil); muhurlenmis gune ekleme 409 ile reddedilir, muhurleme UTC gun bitiminden en az 5 dakika sonra yapilir ve makbuz kaniti muhurlu lastSeq ile sinirlanir.

### Ek (guvenlik incelemesi 2): partner anahtari ve UTILITY_BILL
- `PartnerKey.keyHash` global tekildir; her partner `HKDF-SHA256(PARTNER_DEMO_KEY, info=partnerId)` ile ayri anahtar alir (seed). Yerel demo icin anahtari hesaplamak: `PARTNER_DEMO_KEY=... node backend/scripts/partner-key.mjs <partnerId>` (stdout; loga yazilmaz, uretimde kullanilmaz). `PARTNER_DEMO_KEY` varsa en az 32 karakter.
- UTILITY_BILL kuponu abone numarasina baglidir: partner istegi `subscriberRef` icerir, sunucu HMAC ozetini saklananla karsilastirir (kosul atomik `updateMany` icinde); eksik/uyusmazsa genel 404.
