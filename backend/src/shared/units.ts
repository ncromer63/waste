// Float64 gosteriminde yarim birimlerin (orn. 0.5005) asagi yuvarlanmasini onler.
const roundThousandths = (value: number): number => Math.round(value * 1000 * (1 + Number.EPSILON));

/** Veritabaninda agirlik tamsayi gram; API'de kg. */
export const kgToG = (kg: number): number => roundThousandths(kg);
export const gToKg = (g: number): number => g / 1000;

/** Depolamada en yakin tam litre/Wh; yarim birimler yukari yuvarlanir. */
export const m3ToL = (m3: number): number => roundThousandths(m3);
export const kwhToWh = (kwh: number): number => roundThousandths(kwh);
export const whToKwh = (wh: number): number => wh / 1000;
