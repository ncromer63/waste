# ADR-0003: Ağırlık kaynağı ve donanım

- **Durum:** Kabul edildi (ekip V0/T-00 onayı bekliyor)
- **Tarih:** 2026-12-19
- **Karşılığı:** `MIMARI.md` §14 K-03

## Bağlam
Tartı donanımı yetişmeyebilir; demo durmamalı.

## Karar
V1'de görevli ağırlığı elle girer (MANUAL). ESP32 + HX711 P1; parçalar S0'da yoksa başlanmaz, S12'de çalışmıyorsa bırakılır. Her ölçümde kaynak (MANUAL/SCALE/SIMULATED) saklanır.

## Sonuçlar
Simüle veri DEMO olarak etiketlenir.
