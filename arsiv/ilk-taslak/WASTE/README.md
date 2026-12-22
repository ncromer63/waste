# WASTE

Organik atığı kaynağında tartan akıllı kutu ve uygulama. Önlenen emisyonu (kg CO₂e) anlık gösterir.
İklim Eylemi hackathonu, 24 saat, 3 kişi.

**Önce oku:** `AGENTS.md` (kurallar) → `MIMARI.md` (mimari ve kapsam) → `docs/TASKS.md` (görevler).

## Gereksinimler

- Python 3.12+
- Node.js LTS
- Telefonda Expo Go (veya uygulamanın web sürümü)

## Çalıştırma

> Bu bölüm v0.1 sonunda (S4) A ve B tarafından gerçek komutlarla doldurulur ve T-131'de temiz klasörde denenir.

```powershell
# Hepsi birden (T-110 ile gelecek)
.\scripts\run-all.ps1
```

Tek tek:

```powershell
# 1) Backend (A)
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e .
uvicorn waste.main:app --host 0.0.0.0 --port 8000

# 2) Sentetik geçmiş veri (C)
python data\seed.py

# 3) Kutu simülatörü (C)
python simulator\simulate.py --hizli

# 4) Mobil uygulama (B)
cd mobile
npm install
npx expo start
```

Telefon ve dizüstü aynı ağda olmalı. Uygulamadaki backend adresi dizüstünün yerel IP'sidir.

## Klasörler

| Klasör | İçerik | Sahip |
|---|---|---|
| `backend/` | FastAPI + SQLite | A |
| `contracts/` | API sözleşmesi | A |
| `config/` | Ayarlar (emisyon faktörü, eşik, kutular) | A |
| `mobile/` | Expo uygulaması | B |
| `simulator/` | Kutu simülatörü | C |
| `device/` | ESP32 + HX711 (koşullu) | C |
| `data/` | Sentetik veri | C |
| `docs/` | Görevler, sunum | Ortak / C |

## Emisyon faktörü

0,72 kg CO₂e / kg organik atık (düzenli depolama yerine kompost). Kaynak ve sınırlamalar: `MIMARI.md` §9.
