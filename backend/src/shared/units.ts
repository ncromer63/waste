/** Veritabaninda agirlik tamsayi gram; API'de kg. */
export const kgToG = (kg: number): number => Math.round(kg * 1000);
export const gToKg = (g: number): number => g / 1000;

/** Depolamada en yakin tam litre/Wh; yarim birimler yukari yuvarlanir. */
export const m3ToL = (m3: number): number => Math.round(m3 * 1000);
export const kwhToWh = (kwh: number): number => Math.round(kwh * 1000);
export const whToKwh = (wh: number): number => wh / 1000;
