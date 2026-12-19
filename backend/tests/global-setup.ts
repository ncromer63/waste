import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import type { TestProject } from 'vitest/node';

const backendDir = join(import.meta.dirname, '..');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

/** Gecici test veritabanina migration ve seed uygular; kosu bitince klasoru siler. */
export default function setup(project: TestProject): () => void {
  const env = project.config.env as Record<string, string>;
  const databaseUrl = env.DATABASE_URL;
  const dbDir = env.TEST_DB_DIR;
  if (!databaseUrl || !dbDir) throw new Error('vitest.config.ts test DATABASE_URL vermedi');

  const run = (args: string[]): void => {
    execFileSync(npx, args, {
      cwd: backendDir,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
      shell: process.platform === 'win32',
    });
  };
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);

  return () => rmSync(dbDir, { recursive: true, force: true });
}
