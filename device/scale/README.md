# ESP32 + HX711 tarti (P1)

Sadece parcalar S0'da eldeyse baslanir; S12'de calismiyorsa birakilir (MIMARI.md K-03).

- Gonderim: `POST /api/v1/scale/readings` · baslik `X-Device-Key` · govde `{ pointId, weightKg, eventId }`
- Wi-Fi ve cihaz anahtari `secrets.h` icinde (git disi). Ornek: `secrets.example.h`.
- Pin ve kalibrasyon degerleri eldeki modulle olculmeden yazilmaz.
- Tarti calismazsa gorevli agirligi elle girer (weightSource = MANUAL); demo durmaz.
