// Turkce sayi ve tarih bicimi: 2,8 kg · 1,67 kg CO2e · 33 WP

const nf = (digits: number) =>
  new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: digits });

const dtf = new Intl.DateTimeFormat('tr-TR', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

// Agirlik sunucuda tamsayi gramdir; 3 basamak hicbir grami gizlemez.
export const formatKg = (kg: number): string => `${nf(3).format(kg)} kg`;
export const formatCo2e = (kg: number): string => `${nf(2).format(kg)} kg CO₂e`;
export const formatKwh = (kwh: number): string => `${nf(1).format(kwh)} kWh`;
export const formatPoints = (p: number): string => `${nf(0).format(p)} WP`;

export const formatDateTime = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return dtf.format(date);
};
