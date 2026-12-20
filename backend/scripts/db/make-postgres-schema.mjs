// schema.prisma -> prisma/postgres/schema.prisma (provider "postgresql").
// Kullanim: node backend/scripts/db/make-postgres-schema.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const prismaDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../prisma');
const source = readFileSync(resolve(prismaDir, 'schema.prisma'), 'utf8');

const providerPattern = /(datasource\s+\w+\s*\{[^}]*?provider\s*=\s*)"sqlite"/;
if (!providerPattern.test(source)) {
  console.error('HATA: datasource provider "sqlite" bulunamadi.');
  process.exit(1);
}

const warnings = [];
if (/@db\.\w+/.test(source)) warnings.push('@db.* oznitelikleri var; PostgreSQL ile uyumunu kontrol et.');
if (/mode:\s*"insensitive"/.test(source)) warnings.push('insensitive mode kullanimi var.');

const output =
  '// UYARI: make-postgres-schema.mjs ile uretildi; elle degistirme.\n' +
  source.replace(providerPattern, '$1"postgresql"');

const target = resolve(prismaDir, 'postgres/schema.prisma');
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, output);
for (const w of warnings) console.warn(`UYARI: ${w}`);
console.log(`Yazildi: ${target}`);
