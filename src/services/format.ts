// Turkce sayi bicimi: 2,8 kg · 1,67 kg CO2e · 33 WP

const nf = (digits: number) =>
  new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: digits });

export const formatKg = (kg: number): string => `${nf(1).format(kg)} kg`;
export const formatCo2e = (kg: number): string => `${nf(2).format(kg)} kg CO₂e`;
export const formatKwh = (kwh: number): string => `${nf(1).format(kwh)} kWh`;
export const formatPoints = (p: number): string => `${nf(0).format(p)} WP`;
