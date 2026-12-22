import fs from 'node:fs';
const f = 'backend/src/server.ts';
let s = fs.readFileSync(f, 'utf8');
s = s.replace("import { loadEnv } from './config/env.ts';", "import { loadEnv } from './config/env.ts';\nimport { calculateCollectionPriority } from './engine/index.ts';");
s = s.replace('createApp({ scaleDeviceKey: env.SCALE_DEVICE_KEY })', `createApp({
  scaleDeviceKey: env.SCALE_DEVICE_KEY,
  collectionPriorityCalculator: (capacityKg, loads, now) =>
    calculateCollectionPriority(coefficients, capacityKg, loads, now),
})`);
fs.writeFileSync(f, s);
