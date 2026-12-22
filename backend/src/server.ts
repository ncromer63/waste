import { createApp } from './app.ts';
import { loadCoefficients } from './config/coefficients.ts';
import { loadEnv } from './config/env.ts';
import { calculateCollectionPriority } from './engine/index.ts';

const env = loadEnv();
const coefficients = loadCoefficients(); // Gecersiz katsayi dosyasi ile baslamaz.

createApp({
  scaleDeviceKey: env.SCALE_DEVICE_KEY,
  collectionPriorityCalculator: (capacityKg, loads, now) =>
    calculateCollectionPriority(coefficients, capacityKg, loads, now),
}).listen(env.PORT, env.HOST, () => {
  console.log(`WASTE API http://${env.HOST}:${env.PORT}/api/v1/health (katsayi ${coefficients.version})`);
});
