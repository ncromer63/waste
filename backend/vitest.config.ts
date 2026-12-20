import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';

// Her test kosusu kendi gecici SQLite dosyasini kullanir; dev.db'ye ve CI ortamina bagli kalmaz.
// tests/global-setup.ts bu dosyaya migration ve seed uygular; DATABASE_URL tum test sureclerine verilir.
const testDbDir = mkdtempSync(join(tmpdir(), 'waste-test-'));
const testDatabaseUrl = `file:${join(testDbDir, 'test.db').replace(/\\/g, '/')}`;

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    globalSetup: ['tests/global-setup.ts'],
    env: { DATABASE_URL: testDatabaseUrl, TEST_DB_DIR: testDbDir },
  },
});
