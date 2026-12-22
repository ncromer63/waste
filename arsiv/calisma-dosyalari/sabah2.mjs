import fs from 'node:fs';
const f = '.claude/devir/NOBET-GUNLUK.md';
let s = fs.readFileSync(f, 'utf8');
s = s.replace(/- \[C icin, T-71\][^\n]*\n/, '- [B icin] Sozlesme 0.1.0 oldu (/operator/collection-priority, CollectionPriority). Frontend kopyasi ayni surume cekilmeli; gorevli/yonetici panelinde seviye rozeti + neden metni + UNKNOWN satiri (ADR-0009 PR-4).\n');
s = s.replace(/- ADR-0009 \(PR #3\)[^\n]*\n/, '');
s += `- ${new Date().toTimeString().slice(0,5)} | T-71 ACILDI (kullanici: C ve B onayladi): engine yamasi + uc + sozlesme 0.1.0 + ADR Kabul; Codex 1. tur 2 error (bozuk veri listeyi 500'e dusuruyordu) duzeltildi, gercek engine testi + mutasyon; 2. tur temiz, YAML js-yaml ile gecerli; V2 9d2c369: check 218/218, canli smoke 19/19 (oncelik 200) | A kuyrugu bos | kalan: C seed (T-61/T-90/T-96), B arayuz, main/etiket ekip karari
`;
fs.writeFileSync(f, s);
