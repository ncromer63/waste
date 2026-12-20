import { PrismaClient } from '@prisma/client';

/** PRISMA_QUERY_COUNT=1 iken calisan sorgu sayaci (olcum icin; varsayilan kapali, sorgu metni tutulmaz). */
export const queryStats = { count: 0 };

function createClient(): PrismaClient {
  if (process.env.PRISMA_QUERY_COUNT !== '1') return new PrismaClient();
  const client = new PrismaClient({ log: [{ emit: 'event', level: 'query' }] });
  client.$on('query', () => {
    queryStats.count += 1;
  });
  return client;
}

/** Tek Prisma istemcisi. Testlerde ayri DATABASE_URL kullanilir. */
export const prisma = createClient();

export const SQLITE_PRAGMAS = [
  'PRAGMA journal_mode=WAL',
  'PRAGMA busy_timeout=5000',
  'PRAGMA synchronous=NORMAL',
] as const;

export function isSqliteUrl(url: string | undefined): boolean {
  return (url ?? 'file:./dev.db').startsWith('file:');
}

/**
 * Yalniz SQLite saglayicisinda: WAL (okuma yazmayi, yazma okumayi engellemez), kilit icin 5 sn bekleme
 * ve NORMAL senkron. Sunucu acilisinda bir kez cagrilir; PostgreSQL'de hicbir sey yapmaz.
 */
export async function configureDatabase(url: string | undefined = process.env.DATABASE_URL): Promise<void> {
  if (!isSqliteUrl(url)) return;
  for (const pragma of SQLITE_PRAGMAS) {
    await prisma.$queryRawUnsafe(pragma);
  }
}
