import fs from 'node:fs';
const f = 'backend/src/server.ts';
let s = fs.readFileSync(f, 'utf8');
s = s.replace("import { loadEnv } from './config/env.ts';", "import { loadEnv } from './config/env.ts';\nimport { getMethodology } from './shared/methodology.ts';");
s = s.replace("const coefficients = loadCoefficients(); // Gecersiz katsayi dosyasi ile baslamaz.", "const coefficients = loadCoefficients(); // Gecersiz katsayi dosyasi ile baslamaz.\n// Metodoloji acilista bir kez okunur: bozuk dosyada sunucu hic baslamaz (istek aninda 500 degil).\ngetMethodology();");
fs.writeFileSync(f, s);
