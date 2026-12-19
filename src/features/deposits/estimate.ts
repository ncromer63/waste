/**
 * T-51: teslim formundaki on gosterim. Katsayi sunucudan gelir (WasteType.pointFactor), kalite "normal" varsayilir.
 * Kesin puan yalniz sunucuda, dogrulamada hesaplanir; bu deger hicbir yere gonderilmez.
 */
export function estimatePoints(weightKg: number, pointFactor: number): number {
  // Backend engine ile ayni kayan nokta toleransi.
  return Math.floor(weightKg * pointFactor + 1e-9);
}
