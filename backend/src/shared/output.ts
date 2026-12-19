import type { z } from 'zod';

/**
 * Cikis semasi sunucunun kendi sozlesmesidir. Ihlal istemci hatasi (ZodError -> 422) degil,
 * sunucu hatasidir (500). Mesajda yalniz alan yollari olur; degerler loga tasinmaz.
 */
export class OutputContractError extends Error {
  constructor(paths: string[]) {
    super(`output contract violated: ${paths.join(', ') || 'root'}`);
    this.name = 'OutputContractError';
  }
}

export function parseOutput<T extends z.ZodTypeAny>(schema: T, value: unknown): z.output<T> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new OutputContractError(parsed.error.issues.map((issue) => issue.path.join('.') || 'root'));
  }
  return parsed.data;
}
