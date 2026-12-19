# ADR-0004: SQLite (Prisma)

- **Durum:** Kabul edildi (ekip V0/T-00 onayı bekliyor)
- **Tarih:** 2026-12-19
- **Karşılığı:** `MIMARI.md` §14 K-04

## Bağlam
Ekip raporu PostgreSQL öneriyordu; 24 saatte kurulum riski var.

## Karar
Prisma + SQLite. PostgreSQL'e geçiş pilot sonrası, provider değişikliğiyle.

## Sonuçlar
Tek dosya veritabanı; ayrı kurulum yok. Eşzamanlılık sınırlı (tek instance).
