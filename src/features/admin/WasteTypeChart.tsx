import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatKg } from '../../services/format.ts';
import type { AdminDashboard } from '../../services/types.ts';

export default function WasteTypeChart({ rows }: { rows: AdminDashboard['byWasteType'] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-support)" />
        <XAxis dataKey="name" tick={{ fill: 'var(--color-ink)', fontSize: 12 }} />
        <YAxis tick={{ fill: 'var(--color-ink)', fontSize: 12 }} unit=" kg" />
        <Tooltip
          formatter={(value: number | string) => [formatKg(Number(value)), 'Doğrulanmış']}
          contentStyle={{
            borderRadius: '12px',
            borderColor: 'var(--color-support)',
            fontSize: '12px',
          }}
        />
        <Bar dataKey="verifiedKg" fill="var(--color-brand)" radius={[8, 8, 0, 0]} maxBarSize={64} />
      </BarChart>
    </ResponsiveContainer>
  );
}
