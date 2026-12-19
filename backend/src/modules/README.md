# Moduller

V1'den itibaren her modul ayni duzeni izler (MIMARI.md §6):

```
<modul>/
  routes.ts       # Express router, middleware (requireAuth / requireRole)
  controller.ts   # HTTP <-> servis donusumu, Zod ile girdi dogrulama
  service.ts      # Is kurallari, transaction siniri
  repository.ts   # Prisma erisimi
  schemas.ts      # Zod semalari (contracts/openapi.yaml ile birebir)
```

| Modul | Sahip | Surum | Uclar |
|---|---|---|---|
| `auth` | A | V1 | /auth/register, /auth/login, /auth/logout, /auth/me |
| `waste` | A | V1 | /waste-types, /collection-points, /deposits, /operator/deposits |
| `rewards` | A | V2 | /rewards/transactions, /me/summary |
| `analytics` | A | V3 | /admin/dashboard |
| `audit` | A | V1 | (dahili) audit kaydi yardimcisi |

Kurallar: bir modul baska modulun tablosuna dogrudan sorgu yazmaz; servis fonksiyonunu cagirir.
Hesaplar sadece `src/engine/` uzerinden yapilir (`estimateDeposit`).
Bos klasor ve sablon dosyasi olusturulmaz; modul ihtiyac olunca yazilir.
