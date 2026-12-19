// Form kurallari sozlesmedeki sinirlarla ayni. Asil dogrulama sunucudadir.
import type { RegisterIn } from './types.ts';

export const MAX_WEIGHT_KG = 50;

export type WeightResult = { ok: true; value: number } | { ok: false; error: string };

/** "2,8" ve "2.8" kabul edilir; en fazla gram hassasiyeti (3 basamak). */
export function parseWeight(input: string): WeightResult {
  const text = input.trim();
  if (text === '') return { ok: false, error: 'Ağırlığı girin.' };
  if (!/^\d+([.,]\d{1,3})?$/.test(text)) {
    return { ok: false, error: 'Ağırlığı sayı olarak girin, örneğin 2,8.' };
  }
  const value = Number(text.replace(',', '.'));
  if (value <= 0) return { ok: false, error: 'Ağırlık 0’dan büyük olmalı.' };
  if (value > MAX_WEIGHT_KG) return { ok: false, error: `Ağırlık en fazla ${MAX_WEIGHT_KG} kg olabilir.` };
  return { ok: true, value };
}

export function validateReason(input: string): string | null {
  const length = input.trim().length;
  if (length < 3) return 'Ret gerekçesi en az 3 karakter olmalı.';
  if (length > 300) return 'Ret gerekçesi en fazla 300 karakter olabilir.';
  return null;
}

export type FieldErrors = Partial<Record<keyof RegisterIn, string>>;

export function validateAuth(mode: 'login' | 'register', v: RegisterIn): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors.email = 'Geçerli bir e-posta girin.';
  if (v.password === '') errors.password = 'Parolayı girin.';
  if (mode === 'register') {
    const name = v.name.trim().length;
    if (name < 2 || name > 80) errors.name = 'Ad 2 ile 80 karakter arasında olmalı.';
    if (v.password.length < 8 || v.password.length > 128) {
      errors.password = 'Parola 8 ile 128 karakter arasında olmalı.';
    }
  }
  return errors;
}
