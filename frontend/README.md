<p align="center">
  <img src="public/brand/WASTE_Ana_Logo_Kucuk.png" alt="WASTE" width="260">
</p>

# WASTE arayüzü

Mutfaktan çıkan organik atığı kayda alan, tartımla doğrulayan ve karşılığında puan veren WASTE uygulamasının web ve telefon arayüzü. Growtogether ekibi KodRota 2026 için geliştiriyor.

Vatandaş teslim talebi açar, görevli tartıp doğrular, puan ve makbuz vatandaşın cüzdanına düşer. Her işlem, herkesin inceleyebildiği bir deftere yazılır; defterde ad ve e-posta yer almaz.

![Ana sayfa](docs/ekranlar/ana-sayfa.webp)

![Telefonda panel, cüzdan, teslim ve mağaza ekranları](docs/ekranlar/telefon.webp)

Görüntülerdeki veriler örnektir (DEMO).

## Telefonda deneyin

<img src="docs/ekranlar/telefon-qr.png" alt="WASTE demo adresinin QR kodu" width="260">

Kameranızı koda tutun ya da [demo adresini](https://experiments-like-counters-fitted.trycloudflare.com/) açın. Adres geçicidir: yalnız sunumu yapan bilgisayar açıkken çalışır. Açılmazsa aşağıdaki adımlarla yerelde çalıştırın.

### Demo hesapları

| Rol | E-posta | Parola |
| --- | --- | --- |
| Vatandaş | `vatandas@demo.waste` | `Demo1234!` |
| Görevli | `gorevli@demo.waste` | `Demo1234!` |
| Yönetici | `yonetici@demo.waste` | `Demo1234!` |

Bu hesaplar yalnız DEMO modunda, örnek veriyle çalışır. Giriş sayfasındaki "Hızlı Demo Hesapları" listesinden tek dokunuşla da girebilirsiniz.

## Hızlı başlangıç

Node.js sürümü `.nvmrc` dosyasındadır.

```bash
npm install
npm run dev
```

Arayüz http://127.0.0.1:5173 adresinde açılır. Backend çalışmıyorsa uygulama kendiliğinden DEMO moduna geçer; ekranları görmek için başka bir şey kurmanız gerekmez.

### Canlı backend ile

Kökteki backend'i `npm run dev:backend` ile `http://127.0.0.1:3000` adresinde başlatın ve sayfayı yenileyin. Vite, `/api` isteklerini oraya iletir.

### DEMO modu

Uygulama açılırken `/api/v1/health` adresini yoklar. Yanıt gelmezse örnek veriyle çalışır ve üst çubukta "DEMO" yazar. Giriş bilgileri [Demo hesapları](#demo-hesapları) bölümündedir. DEMO kayıtları bellekte durur; sayfa yenilenince sıfırlanır.

## Ekranlar

| Adres | Kim görür | Ne yapar |
| --- | --- | --- |
| `/` | Herkes | Tanıtım, toplam etki, Türkiye istatistikleri |
| `/seffaflik` | Herkes | Günlük kayıt özetleri, makbuz doğrulama |
| `/giris` | Herkes | Giriş, bireysel ve kurumsal kayıt |
| `/kvkk`, `/durum` | Herkes | Aydınlatma metni, sistem durumu |
| `/vatandas` | Vatandaş | Etki özeti, son teslimler, puan defteri |
| `/teslim` | Vatandaş | Teslim talebi ve geçmişi |
| `/cuzdan` | Vatandaş | Puan, seviye, makbuzlar, harcamalar |
| `/magaza` | Vatandaş | Puanla ödül alma |
| `/kurum`, `/hesabim` | Giriş yapan herkes | Kurum toplulukları, hesap ayarları |
| `/gorevli` | Görevli, yönetici | Tartma, doğrulama, reddetme |
| `/yonetim` | Yönetici | Toplam etki ve atık türü dağılımı |

## Telefona kurma

Uygulama HTTPS üzerinden yayınlandığında telefona kurulabilir (PWA). Android'de ana sayfadaki "Uygulamayı kur" tuşu, iPhone'da Safari'nin Paylaş menüsündeki "Ana Ekrana Ekle" kullanılır. Kurulan uygulama internet yokken de açılır; `/api` yanıtları önbelleğe alınmaz.

Service worker yalnız üretim derlemesinde çalışır. `npm run dev` ile kurulum denenemez.

## Komutlar

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm test` | Testler (Vitest) |
| `npm run typecheck` | TypeScript denetimi |
| `npm run build` | `dist/` klasörüne üretim derlemesi |
| `npm run preview` | Derlemeyi yerelde sunar |
| `npm run check` | Tip denetimi, test ve derleme; CI da bunu çalıştırır |

## Klasörler

```text
contracts/       API sözleşmesinin kopyası (elle değiştirilmez)
docs/            Marka kılavuzu, sürüm notları, ekran görüntüleri
public/          Logo, uygulama simgeleri, manifest, service worker
src/app/         Yönlendirme, oturum, genel stiller
src/components/  Ortak arayüz parçaları
src/features/    Ekranlar, konu başına bir klasör
src/layouts/     Üst çubuk, alt menü, sayfa iskeleti
src/pwa/         Kurulum ve çevrimdışı bildirimi
src/services/    API istemcisi, DEMO verisi, biçimlendirme, doğrulama
```

React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7 ve Recharts kullanılır.

## Katkı

- Puan, CO₂e ve enerji değerlerini sunucu hesaplar; arayüz gelen değeri gösterir. Teslim formundaki puan önizlemesi tahminidir.
- `contracts/openapi.yaml` burada değiştirilmez. Değişiklik kökteki `contracts/openapi.yaml` dosyasında yapılır, sonra kopyalanır.
- Örnek veriler her zaman "DEMO" etiketi taşır.
- Dallar `b/frontend` dalına PR ile birleşir. PR açmadan önce `npm run check` temiz olmalıdır.

Kuralların tamamı [AGENTS.md](AGENTS.md), sürüm geçmişi [CHANGELOG.md](CHANGELOG.md) dosyasındadır.

## Lisanslar

Başlık yazı tipi Gabarito, SIL Open Font License 1.1 ile dağıtılır: [lisans metni](public/licenses/gabarito-OFL.txt).
Simgeler Lucide projesindendir: [lisans metni](public/licenses/lucide.txt).
