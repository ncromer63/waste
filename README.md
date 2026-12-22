<p align="center">
  <img src="frontend/public/brand/WASTE_Ana_Logo_Kucuk.png" alt="WASTE" width="260">
</p>

# WASTE — Organik Atık Teslim ve Ödül Uygulaması

*Bugünün atıkları, yarının enerjisi.*

WASTE, mutfaktan çıkan organik atığı kayda alan, görevli tartımıyla doğrulayan ve karşılığında puan veren bir web ve telefon uygulamasıdır. Doğrulanan her kilogram için önlenen emisyonu (kg CO₂e) ve teorik biyogaz enerjisini hesaplar. Growtogether ekibi tarafından KodRota 2026 için, İklim Eylemi temasında geliştirildi.

- **`backend/`:** Node.js + Express 5 + TypeScript + Prisma (SQLite) ile REST API sunucusu (`localhost:3000`).
- **`frontend/`:** React 19 + Vite + TypeScript + Tailwind CSS 4 ile kullanıcı arayüzü (`localhost:5173`).

![Ana sayfa](frontend/docs/ekranlar/ana-sayfa.webp)

![Telefonda panel, cüzdan, teslim ve mağaza ekranları](frontend/docs/ekranlar/telefon.webp)

> Görüntülerdeki veriler örnektir (DEMO).

---

## ✨ Özellikler

- **Teslim ve doğrulama:** Vatandaş teslim talebi açar, görevli tartıp doğrular ya da gerekçesiyle reddeder.
- **Puan ve cüzdan:** Doğrulanan teslim puan kazandırır. Fidan, Filiz, Ağaç ve Orman seviyeleri vardır; puanlar 12 ay geçerlidir.
- **Ödül mağazası:** Puanlar indirim koduna, hediye çekine veya fatura desteğine dönüşür (demo teklifler).
- **Şeffaflık defteri:** Kayıtlar zincirleme özetlerle bağlanır, her gün için bir kök yayımlanır. Defterde ad ve e-posta yer almaz.
- **Kurum hesapları:** Kampüs, belediye, işletme, okul ve apartmanlar davet koduyla topluluk kurar.
- **Kötüye kullanım sınırı:** Kişi başına günde 3 teslim; puanlanan ağırlık günde 10, haftada 35, ayda 100 kg ile sınırlıdır.
- **Toplama önceliği:** Bekleyen teslimlere göre hangi noktaya önce gidileceğini önerir.
- **Verilerimi sil:** Kullanıcı kişisel verilerini uygulamadan silebilir.
- **Telefona kurulum:** Arayüz, HTTPS üzerinden yayınlandığında telefona uygulama gibi kurulur (PWA).

---

## 🚀 Hızlı Başlangıç

### Gereksinimler

- **[Node.js](https://nodejs.org/)** v22 (`npm` birlikte gelir)
- **Git**

Veritabanı SQLite'tır, ayrıca kurulum gerekmez.

### Adım Adım Kurulum (Windows)

#### 1. Depoyu İndirin

```powershell
git clone https://github.com/ncromer63/waste.git
cd waste
```

#### 2. Kurulumu Çalıştırın

```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup.ps1
```

Bu betik `.env` dosyasını rastgele bir anahtarla oluşturur, bağımlılıkları kurar, veritabanını hazırlar ve örnek verileri yükler.

#### 3. Sunucuları Başlatın

İki ayrı terminalde:

```powershell
npm run dev:backend
```

```powershell
npm run dev:frontend
```

#### 4. Tarayıcıda Açın

```text
http://127.0.0.1:5173
```

> Yalnız arayüzü görmek isterseniz backend'i başlatmayın. Arayüz kendiliğinden DEMO moduna geçer ve örnek veriyle çalışır.

---

## 👤 Demo Hesapları

| Rol | E-posta | Parola |
|---|---|---|
| **Vatandaş** | `vatandas@demo.waste` | `Demo1234!` |
| **Görevli** | `gorevli@demo.waste` | `Demo1234!` |
| **Yönetici** | `yonetici@demo.waste` | `Demo1234!` |

> Bu hesaplar yalnız yerel deneme içindir.

---

## 🖥️ Ekranlar

| Sayfa | Adres | Kim Görür | Açıklama |
|---|---|---|---|
| **Ana Sayfa** | `/` | Herkes | Tanıtım, toplam etki, Türkiye istatistikleri |
| **Şeffaflık** | `/seffaflik` | Herkes | Günlük kayıt özetleri, makbuz doğrulama |
| **Giriş / Kayıt** | `/giris` | Herkes | Bireysel ve kurumsal giriş |
| **Panel** | `/vatandas` | Vatandaş | Etki özeti, son teslimler |
| **Teslim** | `/teslim` | Vatandaş | Teslim talebi ve geçmişi |
| **Cüzdan** | `/cuzdan` | Vatandaş | Puan, seviye, makbuzlar |
| **Mağaza** | `/magaza` | Vatandaş | Puanla ödül alma |
| **Kurum** | `/kurum` | Giriş yapan herkes | Kurum toplulukları |
| **Görevli** | `/gorevli` | Görevli, yönetici | Tartma, doğrulama, reddetme, toplama önceliği |
| **Yönetim** | `/yonetim` | Yönetici | Toplam etki ve atık türü dağılımı |

---

## 📋 REST API Özeti

Tüm uçlar `/api/v1` altındadır. Tam sözleşme: [contracts/openapi.yaml](contracts/openapi.yaml).

| Yöntem | Uç | Yetki | Açıklama |
|:---:|---|:---:|---|
| **GET** | `/health` | Herkes | Sağlık kontrolü |
| **POST** | `/auth/register`, `/auth/login` | Herkes | Kayıt ve giriş (oturum çerezi) |
| **POST** | `/deposits` | Vatandaş | Teslim talebi açar |
| **GET** | `/me/summary`, `/me/loyalty`, `/me/limits` | Giriş yapan | Etki özeti, puan seviyesi, kalan sınırlar |
| **GET** | `/me/receipts/{eventId}` | Giriş yapan | Doğrulanabilir makbuz |
| **POST** | `/me/erase` | Giriş yapan | Kişisel verileri siler |
| **POST** | `/operator/deposits/{id}/verify`, `/reject` | Görevli | Teslimi doğrular veya reddeder |
| **GET** | `/operator/collection-priority` | Görevli | Toplama önceliği listesi |
| **POST** | `/rewards/offers/{offerId}/redeem` | Giriş yapan | Puanla ödül alır |
| **POST** | `/orgs`, `/orgs/join` | Giriş yapan | Kurum kurar veya kuruma katılır |
| **GET** | `/transparency/days`, `/transparency/summary` | Herkes | Şeffaflık defteri |
| **GET** | `/admin/dashboard` | Yönetici | Yönetim özeti |

---

## 🛠️ Kullanım Komutları

```powershell
# Geliştirme sunucuları
npm run dev:backend
npm run dev:frontend

# Tüm kontroller: tip denetimi, test ve derleme
npm run check:all

# Yalnız backend / yalnız arayüz
npm run check
npm run check:frontend

# Çalışan sunucuda uçtan uca demo denemesi
npm run smoke -w backend

# Örnek verileri yeniden yükle
npm run db:seed

# Veritabanını sıfırla (yerel verileri siler)
npm run db:reset
```

Birleştirme sırasındaki sonuç (22.12.2026): backend 340, arayüz 169 test geçti; uçtan uca deneme 19/19.

---

## ⚙️ Ortam Değişkenleri

`backend/.env` dosyasını kurulum betiği oluşturur; örneği [backend/.env.example](backend/.env.example) içindedir.

| Değişken | Zorunlu | Açıklama |
|---|:---:|---|
| `DATABASE_URL` | Hayır | SQLite dosya yolu; varsayılan `file:./dev.db` |
| `AUTH_SECRET` | Evet | En az 32 karakterlik rastgele anahtar |
| `FRONTEND_URL` | Hayır | Arayüz adresi; varsayılan `http://127.0.0.1:5173` |
| `SCALE_DEVICE_KEY` | Hayır | ESP32 tartı anahtarı (en az 32 karakter); boşsa tartı istekleri reddedilir |
| `PARTNER_DEMO_KEY` | Hayır | Partner kupon doğrulaması (en az 32 karakter); yoksa bu uç kapalıdır |

> **Güvenlik notu:** `.env`, veritabanı dosyaları ve `device/scale/secrets.h` depoya girmez.

---

## 📁 Proje Yapısı

```text
waste/
├── backend/      API sunucusu, veritabanı şeması, puan ve iklim hesabı
├── frontend/     Web ve telefon arayüzü
├── contracts/    API sözleşmesi (OpenAPI)
├── config/       Katsayılar ve kaynaklı kamu istatistikleri
├── device/       ESP32 tartı yazılımı
├── docs/         Kararlar, sprintler, araştırma, raporlar
├── management/   Ekip planı ve yönetim notları
├── sunum/        Son sunum, eski sürümler, ekran görüntüleri
├── assets/       Logolar ve marka görselleri
├── tasks/, uat/  Görev kartları ve kullanıcı senaryoları
├── scripts/      Kurulum ve kontrol betikleri
└── arsiv/        İlk taslak, günlükler, eski PR kayıtları
```

---

## 🌍 İklim Hesabı

Her kilogram organik atık için **0,60 kg CO₂e** önlenen emisyon varsayılır: düzenli depolama yerine biyogaz (EPA WARM v16). Değer tahmini potansiyeldir. Yöntem ve sınırlamalar [MIMARI.md](MIMARI.md) §9 içindedir.

---

## 📚 Belgeler

| Belge | İçerik |
|---|---|
| [MIMARI.md](MIMARI.md) | Mimari ve teknik kararlar |
| [WASTE.md](WASTE.md) | Projenin tamamı tek dosyada |
| [docs/decisions/](docs/decisions/README.md) | Mimari karar kayıtları (ADR) |
| [docs/arastirma/](docs/arastirma) | Araştırma notları |
| [sunum/son/](sunum/son) | Son sunum, PDF, demo videosu, konuşma metni |
| [docs/BIRLESTIRME.md](docs/BIRLESTIRME.md) | Eski üç deponun nasıl birleştiği |
| [CHANGELOG.md](CHANGELOG.md) | Sürüm geçmişi |

---

## 👥 Ekip — Growtogether

| Kişi | Alan |
|---|---|
| [ncromer63](https://github.com/ncromer63) | Backend ve yönetim |
| [Hayrunnisa64](https://github.com/Hayrunnisa64) | Arayüz |
| [keremalcc](https://github.com/keremalcc) | Hesap motoru, örnek veri, sunum |
