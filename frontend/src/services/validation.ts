// Form kurallari sozlesmedeki sinirlarla ayni. Asil dogrulama sunucudadir.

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

export const MIN_REVIEW_NOTE = 10;

export function validateReviewNote(input: string): string | null {
  return input.trim().length < MIN_REVIEW_NOTE
    ? `İnceleme notu en az ${MIN_REVIEW_NOTE} karakter olmalı.`
    : null;
}

export function validateReason(input: string): string | null {
  const length = input.trim().length;
  if (length < 3) return 'Ret gerekçesi en az 3 karakter olmalı.';
  if (length > 300) return 'Ret gerekçesi en fazla 300 karakter olabilir.';
  return null;
}

export type SubscriberResult = { ok: true; value: string } | { ok: false; error: string };

/** Abone/tesisat no: 6-20 rakam (bosluk ve tire temizlenir). Asil dogrulama sunucudadir. */
export function parseSubscriberRef(input: string): SubscriberResult {
  const text = input.replace(/[\s-]/g, '');
  if (text === '') return { ok: false, error: 'Abone/tesisat numarasını girin.' };
  if (!/^\d{6,20}$/.test(text)) return { ok: false, error: 'Abone/tesisat numarası 6-20 rakamdan oluşmalı.' };
  return { ok: true, value: text };
}
