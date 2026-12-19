/** Veritabaninda agirlik tamsayi gram; API'de kg. */
export const kgToG = (kg: number): number => Math.round(kg * 1000);
export const gToKg = (g: number): number => g / 1000;
export const whToKwh = (wh: number): number => wh / 1000;
