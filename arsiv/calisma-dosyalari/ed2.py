def rw(p,f):
    s=open(p,encoding='utf-8').read(); s=f(s); open(p,'w',encoding='utf-8').write(s)
NOTE="> İstisna (A kararı, 2026-12-19): A'nın işleri; V1 kapısı B/C maddeleri ve G0 ekip maddeleri açık."
def v1(s):
    for a in ['Yanlış rol 403, başkasının kaydı erişilemez','Sunucu yeniden başlatılınca veri duruyor','`guvenlik-denetci`: açık kritik/yüksek bulgu yok']:
        s=s.replace('- [ ] '+a,'- [x] '+a)
    s=s.replace('- [ ] Demo adım 1–2 çalışıyor (teslim → doğrulama)','- [x] Demo adım 1–2 çalışıyor (teslim → doğrulama)')
    s=s.replace('## Kanıt\n','''## Kanıt
- T-10..T-15 Bitti; entegrasyon dalı `a/V1-entegrasyon`, taslak PR ncromer63/waste-backend#1; `npm run check` yeşil.
- Yanlış rol 403, başkasının kaydı erişilemez: `roles.test.ts`, `deposits.test.ts`, `operator.test.ts` (görevli nokta kapsamı).
- Yeniden başlatma: A-05 canlı deneme, veri duruyor.
- Güvenlik: Opus + agy incelemesi, kritik/yüksek bulgu yok; agy P1 (görevli kapsamı) düzeltildi.
- Demo adım 1–2: canlı (görevli doğrular, ikinci doğrulama 409).
- A-01…A-06 açık (C'nin T-31'i).
''',1)
    return s
def v2(s):
    s=s.replace('**Durum:** Başlamadı · **Başlangıç:** S? · **Kapanış:** S?','**Durum:** Başladı · **Başlangıç:** 2026-12-19 · **Kapanış:** S?\n\n'+NOTE)
    s=s.replace('- [ ] A-07','- [x] A-07').replace('- [ ] E-03','- [x] E-03')
    s=s.replace('## Kanıt\n','''## Kanıt
- T-40, T-41 Bitti; entegrasyon dalı `a/V2-entegrasyon`, taslak PR ncromer63/waste-backend#2; `npm run check` 11 dosya 105/105 yeşil.
- `verify-transaction.test.ts`: E-01..E-04 hesapları, A-07 eşzamanlı doğrulamada tek puan, A-08 reddedilen toplamlara girmez.
- Sertleştirme f2b3dd9: puan DB'ye yazılan yuvarlanmış ağırlıkla; P2002/P2034 -> 409.
- Güvenlik: Opus security-auditor error yok; agy-review error yok.
- T-41: `summary.test.ts` (A-08, kullanıcı izolasyonu).
''',1)
    return s
def v3(s):
    s=s.replace('**Durum:** Başlamadı · **Başlangıç:** S? · **Kapanış:** S?','**Durum:** Başladı · **Başlangıç:** 2026-12-19 · **Kapanış:** S?\n\n'+NOTE)
    s=s.replace('- [ ] A-09','- [x] A-09')
    s=s.replace('## Kanıt\n','''## Kanıt
- T-70 Bitti: `GET /admin/dashboard` (yalnız ADMIN, yalnız VERIFIED, tüm okumalar tek transaction); `a/V2-entegrasyon` içinde, taslak PR ncromer63/waste-backend#2.
- `admin-dashboard.test.ts` 16 test (yetki 401/403/200, şema, A-09, tür dağılımı, userCount=CITIZEN sayısı, includesDemoData).
- Canlı: oturumsuz 401, vatandaş 403, görevli 403, yönetici 200.
- agy-review error yok; P2 includesDemoData düzeltildi (1f148d4). Karar: userCount = CITIZEN rolü.
- Açık: "VERIFIED olmayan tür listede yok" testinin ön koşulu garanti değil (P3).
''',1)
    return s
rw('docs/sprints/V1.md',v1);rw('docs/sprints/V2.md',v2);rw('docs/sprints/V3.md',v3)
