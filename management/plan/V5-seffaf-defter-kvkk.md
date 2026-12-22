# V5 taslak: Blokzincir mantığıyla şeffaf ve KVKK'ya uygun puan defteri

Durum: **Taslak (ADR-0010 adayı)**. Ekip onayı ve avukat görüşü gerekir. Kod yok.
Dayanak: `plan/genisleme-arastirma.md` (EDPB Guidelines 02/2025 v2.0, 6493, EPDK).

## 1. Hedef

- Herkes şunu doğrulayabilmeli: "Bu puan ve bu kg, gerçekten doğrulanmış bir teslime dayanıyor; sonradan değiştirilmedi."
- Kimse şunu görememeli: "Bu teslimi kim yaptı."
- Kullanıcı silinmek isterse silinebilmeli (KVKK md. 7), zincir bozulmadan.

## 2. Temel ilke: veri zincir dışında, kanıt zincirde

| Nerede | Ne | Kişisel veri mi |
|---|---|---|
| Veritabanı (PostgreSQL, V5) | Ad, e-posta, parola özeti, teslimler, puan defteri | Evet; KVKK kapsamında, silinebilir |
| Kişiye özel anahtar tablosu | Her kullanıcı için rastgele 32 bayt anahtar (`user_key`) | Evet; silinince bağ kopar |
| Zincir / şeffaflık defteri | Yalnız olay **taahhüdü** (commitment) ve günlük Merkle kökü | Anahtar silindikten sonra bağlanamaz; öncesinde EDPB'ye göre kişisel veri sayılabilir, DPIA şart |
| Herkese açık sayfa | Günlük toplamlar (kg, CO₂e, puan, teslim sayısı), Merkle kökleri | Hayır (toplu) |

Taahhüt: `c = HMAC-SHA256(user_key, olay_kimliği ‖ tür ‖ kg ‖ puan ‖ katsayı_sürümü ‖ zaman)`.
Zincire yalnız `c` ve olay türü yazılır. Ad, e-posta, kullanıcı kimliği, nokta adresi yazılmaz.

## 3. Şeffaflık nasıl sağlanır

1. Her doğrulama, puan kazanma ve puan harcama bir **olay** olur ve yalnız eklenebilir (append-only) deftere yazılır. Her kayıt bir öncekinin özetini içerir (hash zinciri), sessizce değiştirilemez.
2. Her gün olay taahhütlerinden bir **Merkle ağacı** kurulur; kök (32 bayt) yayımlanır:
   - Faz 1: herkese açık şeffaflık sayfası + kökün izinli zincire yazılması.
   - Faz 2: kurumlar (belediye, partner market, enerji şirketi) izinli zincirin düğümü olur; kökü kendileri de tutar.
3. Kullanıcı her teslimde bir **makbuz** alır: olay alanları + Merkle kanıtı. Makbuzu kimse görmeden kendisi doğrulayabilir: "Benim teslimim o günün kökünde var."
4. Denetçi (belediye, bağımsız) toplu raporu köklerle karşılaştırır; tek tek kişileri görmeden toplamın tutarlı olduğunu doğrular.

## 4. Silme hakkı (kripto-parçalama)

- Kullanıcı silinince: veritabanındaki kişisel veri silinir **ve** `user_key` silinir.
- Zincirdeki `c` değerleri kalır, ama anahtar olmadan hiçbir kişiye bağlanamaz.
- Toplamlar (kg, CO₂e) anonim istatistik olarak kalır.
- Avukat görüşü: anahtar silmenin KVKK'da "yok etme / anonim hâle getirme" sayılıp sayılmadığı.

## 5. Zincir seçimi

| Seçenek | Artı | Eksi | Öneri |
|---|---|---|---|
| Kamuya açık zincir (Ethereum vb.) | Herkes doğrular | Gas ücreti, silinmez, kripto para ve 6493 algısı | Önerilmez |
| İzinli zincir (Hyperledger Besu / Fabric) | Kurumlar düğüm olur, ücretsiz, erişim kontrollü | İşletme yükü | Faz 2 |
| Kendi şeffaflık defterimiz + yayımlanan Merkle kökü | Basit, hemen yapılır, aynı doğrulama garantisi | Tek işletici (kök yayınıyla dengelenir) | **Faz 1** |

Faz 1 ile başlamak, kodu Faz 2'ye taşınabilir tutar: olay ve taahhüt biçimi aynı kalır, yalnız kökün yazıldığı yer değişir.

## 6. Sadakat zinciri (puan)

- Puan yalnız WASTE içinde geçerli, **nakde çevrilmez, başkasına devredilmez**, son kullanma tarihi var (6493 riskini azaltır).
- Kurum hesapları: kurumun çalışanları kurum adına teslim eder; kurum puanı ayrı tutulur; kurumsal sıralama toplu.
- Harcama: puan → partner kurumun **kapalı devre indirim kodu** (ör. kafeterya, belediye hizmeti). Harcama da zincirde olay olur.
- Riskli, avukat görüşü olmadan yapılmaz: üçüncü taraf hediye çeki, doğal gaz faturası mahsubu (EPDK, dağıtım şirketi anlaşması).

## 7. KVKK yükümlülükleri

- Aydınlatma metni: zincire ne yazıldığı, neyin yazılmadığı, silmenin nasıl çalıştığı.
- Veri koruma etki değerlendirmesi (DPIA) zorunlu kabul edilir (EDPB 02/2025).
- Kurumlarla ortak veri sorumluluğu / veri işleyen sözleşmesi.
- VERBİS kaydı, saklama-imha politikası.
- Veri minimizasyonu: kg tam değeri yerine gerekirse aralık (bucket) yazılabilir.

## 8. Backend tasarımı (özet)

- Tablolar: `ledger_event` (yalnız ekleme, `prev_hash`), `user_key`, `merkle_root` (gün, kök, yayın yeri), `organization`, `organization_member`, `reward_offer`, `redemption`.
- Servisler: `LedgerService.append(event)` doğrulama transaction'ı içinde; gece `MerkleJob`; `ReceiptService.proof(eventId)`; `ErasureService.erase(userId)` (veri + anahtar).
- Uçlar: `GET /transparency/days`, `GET /transparency/days/{date}` (toplam + kök), `GET /me/receipts/{eventId}` (makbuz + kanıt), `POST /me/erase`, kurum ve ödül uçları.
- Puan, CO₂e ve enerji hesabı yine yalnız engine'de.

## 9. Frontend tasarımı (özet)

- Şeffaflık sayfası (girişsiz): günlük toplamlar, Merkle kökleri, "makbuzumu doğrula" kutusu (doğrulama tarayıcıda yapılır, veri sunucuya gitmez).
- Vatandaş: makbuzlarım, puan cüzdanı, indirim kodları, "verilerimi sil".
- Kurum: kurum paneli, üyeler, kurum puanı, raporlar.
- Giriş: bireysel / kurumsal sekmesi; kurum için davet bağlantısı (SSO Faz 2).

## 10. Avukat görüşü gerekenler

1. Taahhüt/hash'in kişisel veri sayılıp sayılmadığı; anahtar silmenin yok etme sayılması.
2. Puanın elektronik para / ödeme aracı sayılma riski (6493).
3. Kampanya mevzuatı, KDV, gelir vergisi/stopaj.
4. Doğal gaz faturası mahsubu (EPDK).
5. Kurumlarla veri sorumluluğu sözleşmesi; VERBİS.
