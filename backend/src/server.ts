import { createApp } from './app.ts';
import { loadCoefficients } from './config/coefficients.ts';
import { loadEnv } from './config/env.ts';
import { calculateCollectionPriority } from './engine/index.ts';
import { getMethodology } from './shared/methodology.ts';

const env = loadEnv();
const coefficients = loadCoefficients(); // Gecersiz katsayi dosyasi ile baslamaz.
// Metodoloji acilista bir kez okunur: bozuk dosyada sunucu hic baslamaz (istek aninda 500 degil).
getMethodology();

createApp({
  scaleDeviceKey: env.SCALE_DEVICE_KEY,
  // T-71 (ADR-0009): toplama onceligi ucu engine ile acilir.
  collectionPriorityCalculator: (capacityKg, loads, now) =>
    calculateCollectionPriority(coefficients, capacityKg, loads, now),
}).listen(env.PORT, env.HOST, () => {
  console.log(`WASTE API http://${env.HOST}:${env.PORT}/api/v1/health (katsayi ${coefficients.version})`);
});
