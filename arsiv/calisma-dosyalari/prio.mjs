// ADR-0009 revizyonu icin dagilim denemesi. Katsayilar config/coefficients.json ornek degerleri.
const KWH_PER_KG = 0.25 * 0.85 * 0.40 * 9.97;
const c = { wf: 0.45, ww: 0.35, we: 0.20, high: 75, medium: 45, waitCap: 48, energyCap: 100 };
const clamp = (x) => Math.min(100, Math.max(0, x));
function prio(capKg, kg, hours) {
  const F = clamp((100 * kg) / capKg);
  const T = clamp((100 * hours) / c.waitCap);
  const E = clamp((100 * kg * KWH_PER_KG) / c.energyCap);
  const raw = c.wf * F + c.ww * T + c.we * E;
  const score = Math.round(raw);
  const lvl = score >= c.high ? 'HIGH' : score >= c.medium ? 'MEDIUM' : 'LOW';
  let floor = lvl;
  if (F >= 100) floor = 'HIGH';
  else if (T >= 100 && lvl === 'LOW') floor = 'MEDIUM';
  return { F: +F.toFixed(1), T: +T.toFixed(1), E: +E.toFixed(1), raw: +raw.toFixed(3), score, lvl, floor };
}
console.log('KWH_PER_KG', KWH_PER_KG);
console.log('E-06 (100kg, 30+30, 12h)', prio(100, 60, 12));
console.log('E-08 (80kg, 50+40, 60h)', prio(80, 90, 60));
console.log('E-11a (200kg, 3kg, 48h)', prio(200, 3, 48));
console.log('E-11b (80kg, 50+30, 0h)', prio(80, 80, 0));
console.log('0.1+0.2 kg toplam', 0.1 + 0.2, 'gram toplam/1000', (100 + 200) / 1000);
// Temsili dagilim: seed kapasiteleri 80/200 kg, yuk 0-120 kg, bekleme 0-72 sa
for (const cap of [80, 200]) {
  const rows = [];
  for (const kg of [3, 10, 25, 40, 60, 80, 120, 200]) {
    const cells = [0, 6, 12, 24, 36, 48, 72].map((h) => {
      const r = prio(cap, kg, h);
      return `${r.score}${r.lvl[0]}${r.floor !== r.lvl ? '>' + r.floor[0] : ''}`;
    });
    rows.push(`${String(kg).padStart(4)} kg | ${cells.join('  ')}`);
  }
  console.log(`\nKapasite ${cap} kg (sutun saat: 0 6 12 24 36 48 72; X>Y = taban kurali)`);
  console.log(rows.join('\n'));
}
