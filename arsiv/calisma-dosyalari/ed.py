import re
p='docs/TASKS.md'
s=open(p,encoding='utf-8').read()
for t in ['T-10','T-11','T-12','T-13']:
    s=s.replace('- [ ] **%s**'%t,'- [x] **%s**'%t)
s=re.sub(r'- \[~\] \*\*T-14\*\*.*\n','- [x] **T-14** `GET /operator/deposits`, `POST .../verify` (şimdilik hesapsız), `POST .../reject` (gerekçe zorunlu). Kanıt: a/V1-entegrasyon, `npm run check` yeşil; canlı: görevli doğrular, ikinci doğrulama 409.\n',s)
s=re.sub(r'- \[~\] \*\*T-15\*\*.*\n','- [x] **T-15** Koşullu güncelleme: sadece PENDING doğrulanır/reddedilir; aksi 409. Kanıt: a/V1-entegrasyon, `npm run check` yeşil; canlı: görevli doğrular, ikinci doğrulama 409.\n',s)
s=re.sub(r'- \[~\] \*\*T-40\*\*.*\n','- [x] **T-40** Doğrulama transaction\'ı: durum + `PointTransaction` (idempotencyKey) + CO₂e + metan + enerji + `coefficientVersion` + AuditLog. Kanıt: a/V2-entegrasyon, `npm run check` 105/105 yeşil; `verify-transaction.test.ts` (E-01..E-04, A-07, A-08).\n',s)
s=s.replace('- [ ] **T-41**','- [x] **T-41**').replace('- [ ] **T-70**','- [x] **T-70**')
open(p,'w',encoding='utf-8').write(s)
