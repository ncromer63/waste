# ADR-0001: Tek repo ve teknoloji yığını

- **Durum:** Kısmen yerini aldı: repo kararı ADR-0008 ile değişti; yığın kararı geçerli
- **Tarih:** 2026-12-19
- **Karşılığı:** `MIMARI.md` §14 K-01

## Bağlam
3 kişi ve 24 saat; ekibin 7 Aralık teknik raporu Express/TS, React/Vite/Tailwind ve Prisma öneriyor. Üç ayrı repo koordinasyon maliyeti yaratır.

## Karar
Tek repo (npm workspaces: backend, frontend). Backend Express + TypeScript + Zod + Prisma; frontend React + TypeScript + Vite + Tailwind; test Vitest + Supertest.

## Sonuçlar
Tek CI, tek sürüm etiketi. İleride firmware ve mobil ayrı repo/workspace olabilir (MIMARI.md §16).
