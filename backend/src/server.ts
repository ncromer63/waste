import { createApp } from './app.ts';
import { loadCoefficients } from './config/coefficients.ts';
import { loadEnv } from './config/env.ts';
import { calculateCollectionPriority } from './engine/index.ts';
import { startSealScheduler } from './modules/ledger/sealer.ts';
import { configureDatabase, prisma } from './shared/db.ts';
import { getMethodology } from './shared/methodology.ts';

const env = loadEnv();
const coefficients = loadCoefficients(); // Gecersiz katsayi dosyasi ile baslamaz.
// Metodoloji acilista bir kez okunur: bozuk dosyada sunucu hic baslamaz (istek aninda 500 degil).
getMethodology();

await configureDatabase(env.DATABASE_URL); // SQLite: WAL + busy_timeout; PostgreSQL'de islem yok

// Muhurleme istek yolundan cikti: acilista ve 5 dk'da bir arka planda; istekler yalniz okur.
const sealer = startSealScheduler();

const server = createApp({
  sealOnRequest: false,
  trustProxy: env.TRUST_PROXY,
  scaleDeviceKey: env.SCALE_DEVICE_KEY,
  // T-71 (ADR-0009): toplama onceligi ucu engine ile acilir.
  collectionPriorityCalculator: (capacityKg, loads, now) =>
    calculateCollectionPriority(coefficients, capacityKg, loads, now),
}).listen(env.PORT, env.HOST, () => {
  console.log(`WASTE API http://${env.HOST}:${env.PORT}/api/v1/health (katsayi ${coefficients.version})`);
});

async function shutdown(): Promise<void> {
  await sealer.stop();
  server.close();
  await prisma.$disconnect();
}
process.once('SIGINT', () => void shutdown());
process.once('SIGTERM', () => void shutdown());
