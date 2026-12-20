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
- Her puan olayı (`EARN`, `REDEEM`, `EXPIRE`, `ADJUST`) için taahhüt: `commitment = HMAC-SHA256(user_key, canonical(olay))`; `canonical` alan sırası sabit JSON (olay kimliği, tür, gram, puan, katsayı sürümü, zaman ISO).
- `ledger_event` tablosu yalnız eklenir: `seq`, `commitment`, `type`, `prev_hash`, `hash = SHA-256(prev_hash ‖ seq ‖ type ‖ commitment)`. Kullanıcı kimliği bu tabloda tutulmaz; bağ yalnız `deposit`/`point_transaction` üzerinden (zincir dışı).
- Her UTC günü için Merkle kökü (`merkle_root`: gün, kök, olay sayısı, son `seq`, son `hash`, yayın zamanı). Kök herkese açık şeffaflık ucundan yayımlanır.

### 2. Makbuz ve doğrulama
- Kullanıcı kendi olayı için makbuz alır: olay alanları + `user_key` ile hesaplanmış taahhüt + Merkle kanıtı + günün kökü.
- Doğrulama istemcide (tarayıcıda) yapılır; makbuz sunucuya geri gönderilmez.
- Şeffaflık sayfası girişsiz: günlük toplamlar (kg, CO₂e, kWh, puan, olay sayısı) + kökler + hash zinciri ucu.

### 3. Silme hakkı (kripto-parçalama)
- `POST /me/erase`: kişisel veri silinir/anonimleştirilir **ve** `user_key` silinir. Defterdeki taahhütler kalır, kimseye bağlanamaz. Toplamlar anonim kalır.
- Hukuki teyit (avukat): anahtar silmenin "anonim hâle getirme/yok etme" sayılması.

### 4. Kurum hesapları
- `Organization` (ad, tür: KAMPUS / BELEDIYE / ISLETME / OKUL / APARTMAN, vergi no opsiyonel), `OrganizationMember` (rol: ORG_ADMIN / MEMBER).
- Giriş: aynı oturum altyapısı; arayüzde "Bireysel / Kurumsal" sekmesi. Kurum yöneticisi davet kodu üretir; üye davetle katılır. SSO Faz 2.
- Kurum puanı = üyelerinin kurum adına yaptığı doğrulanmış teslimlerin toplamı (ayrı defter alanı `organizationId`). Kurum panelinde yalnız toplu ve üye takma adlı sıralama.

### 5. Kapalı devre sadakat
- Puan: WASTE içinde geçerli, **nakde çevrilmez, devredilemez**, son kullanma 12 ay (katsayıdan, `config/coefficients.json` `loyalty`).
- Seviye (rozet): toplam doğrulanmış kg eşiklerine göre (Fidan / Filiz / Ağaç / Orman); hesap engine'de.
- Ödül teklifi (`RewardOffer`): partner kurum, puan bedeli, stok, geçerlilik, tür `DISCOUNT_CODE` (Faz 1). `GIFT_CARD` ve `UTILITY_BILL` türleri şemada tanımlı ama **devre dışı** (avukat ve EPDK/dağıtım şirketi anlaşması gelene kadar).
- Harcama (`Redemption`): tek transaction'da bakiye kontrolü + `REDEEM` defter olayı + tek kullanımlık kod. Çift harcama koşullu güncellemeyle engellenir (T-15 deseni).

### 6. Ölçek (100 → 100 bin)
- Veritabanı: PostgreSQL (Prisma provider değişimi + `docker-compose.yml`); SQLite yalnız yerel demo/test profili olarak kalabilir (ayrı şema dosyası yerine tek şema + provider ortam değişkeniyle değil, Prisma kısıtı nedeniyle `schema.postgres.prisma` üretimi betikle — uygulama kartında doğrulanacak).
- Uygulama durumsuz (oturum DB'de) → yatay ölçek mümkün. Sayfalı listeler (cursor), indeksler (`deposit(status, pointId)`, `ledger_event(seq)`), Merkle işi günlük toplu.
- Yük testi hedefleri (kart T-118): 100 eşzamanlı kullanıcıda p95 < 300 ms; 10 bin kullanıcı verisiyle liste uçları p95 < 500 ms. 100 bin için tahmini mimari belgeye yazılır, ölçülmeden iddia edilmez.

### 7. Gerçek veri
- Kamu istatistiği (TÜİK belediye atık istatistikleri vb.) `config/public-stats.json` içinde **kaynak, tarih, lisans** alanlarıyla; şeffaflık sayfasında "Türkiye bağlamı" olarak gösterilir. Kaynağı doğrulanmayan sayı girilmez.
- Kullanıcı verisi gerçek pilot kullanımıyla oluşur; demo verisi `isDemo` ile işaretli kalır.

## Sonuçlar

- Olumlu: şeffaflık (değiştirilemezlik kanıtı) kişisel veri ifşa etmeden sağlanır; silme hakkı korunur; Faz 2'ye taşınabilir.
- Olumsuz: tek işletici riski (kök yayını ve ileride izinli zincir ile azaltılır); PostgreSQL işletme yükü; hukuki belirsizlikler.
- Sözleşme `0.1.0 → 0.2.0` (yalnız ekleme): şeffaflık, makbuz, silme, kurum, ödül uçları.

## Avukat görüşü gerekenler
1. Taahhüdün (anahtarlı hash) kişisel veri sayılması; anahtar silmenin yok etme sayılması.
2. Puanın e-para / ödeme aracı sayılma riski (6493), son kullanma ve devredilemezlik yeterli mi.
3. Kampanya mevzuatı, KDV, gelir vergisi / stopaj.
4. Hediye çeki ve doğal gaz faturası mahsubu (EPDK, dağıtım şirketi).
5. Kurumlarla ortak veri sorumluluğu sözleşmesi, aydınlatma metni, VERBİS, DPIA.
