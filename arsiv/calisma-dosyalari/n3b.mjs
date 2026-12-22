import fs from 'node:fs';
const a = 'backend/src/app.ts';
let t = fs.readFileSync(a, 'utf8');
t = t.replace(`  api.use(createScaleRouter({
      deviceKey: options.scaleDeviceKey ?? process.env.SCALE_DEVICE_KEY,
      readingLimit: options.scaleReadingLimit,
    }),
  );`, `  api.use(
    createScaleRouter({
      deviceKey: options.scaleDeviceKey ?? process.env.SCALE_DEVICE_KEY,
      readingLimit: options.scaleReadingLimit,
    }),
  );`);
fs.writeFileSync(a, t);
