import fs from 'node:fs';
const f = 'backend/src/modules/priority/service.ts';
let s = fs.readFileSync(f, 'utf8');
const a = `    pendingDeclaredKg: gToKg(totalDeclaredWeightG),
    oldestPendingAt: oldestPendingAt ? oldestPendingAt.toISOString() : null,`;
if (!s.includes(a)) throw new Error('common');
s = s.replace(a, `    // Bozuk veri (negatif toplam, gecersiz tarih) listeyi dusurmez: engine o noktayi UNKNOWN yapar,
    // ortak alanlar sozlesme sinirinda kalir (ADR-0009 hata yalitimi).
    pendingDeclaredKg: totalDeclaredWeightG > 0 ? gToKg(totalDeclaredWeightG) : 0,
    oldestPendingAt:
      oldestPendingAt && Number.isFinite(oldestPendingAt.getTime()) ? oldestPendingAt.toISOString() : null,`);
fs.writeFileSync(f, s);
