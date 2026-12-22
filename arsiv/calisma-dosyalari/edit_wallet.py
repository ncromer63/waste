p='src/features/wallet/WalletPage.tsx'
s=open(p,encoding='utf-8').read()
s=s.replace("import type { LedgerEventType, Loyalty, LoyaltyLevel, ReceiptSummary, Redemption }","import type {\n  LedgerEventType,\n  Loyalty,\n  LoyaltyLevel,\n  MyLimits,\n  ReceiptSummary,\n  Redemption,\n}")
s=s.replace("""/** Makbuz satiri.""","""function LimitBar({ label, usedKg, maxKg, extra }: { label: string; usedKg: number; maxKg: number; extra?: string }) {
  const remaining = Math.max(0, maxKg - usedKg);
  const pct = maxKg > 0 ? Math.min(100, Math.round((usedKg / maxKg) * 100)) : 100;
  const full = remaining <= 0;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs font-medium text-ink/70">{label}</p>
        <p className="text-xs font-semibold text-deep">
          {formatKg(usedKg)} / {formatKg(maxKg)}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} kullanımı`}
        aria-valuemin={0}
        aria-valuenow={Math.min(usedKg, maxKg)}
        aria-valuemax={maxKg}
        className="h-2.5 w-full overflow-hidden rounded-full bg-support"
      >
        <div className={`h-full rounded-full transition-all ${full ? 'bg-danger' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-ink/70">
        {full ? 'Sınıra ulaşıldı; yeni teslimler puan kazandırmaz.' : `Kalan: ${formatKg(remaining)}`}
        {extra ? ` · ${extra}` : ''}
      </p>
    </div>
  );
}

/** Puanlanabilir kg sinirlari (sunucudan gelir; burada hesap yapilmaz, yalniz kalan gosterilir). */
export function LimitsCard({ limits }: { limits: MyLimits }) {
  return (
    <section
      aria-label="Puanlanabilir kg sınırları"
      className="space-y-4 rounded-[var(--radius-card)] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]"
    >
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-deep">Puanlanabilir kg sınırlarım</h2>
        <p className="mt-1 text-xs text-ink/75">
          Hane gerçekliğine göre üst sınır var; sınırın üstündeki teslim kaydedilir ve iklim etkisine sayılır ama puan
          kazandırmaz.
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <LimitBar
          label="Bugün"
          usedKg={limits.day.usedKg}
          maxKg={limits.day.maxKg}
          extra={`${limits.day.deposits} / ${limits.day.maxDeposits} teslim`}
        />
        <LimitBar label="Bu hafta" usedKg={limits.week.usedKg} maxKg={limits.week.maxKg} />
        <LimitBar label="Bu ay" usedKg={limits.month.usedKg} maxKg={limits.month.maxKg} />
      </div>
    </section>
  );
}

/** Makbuz satiri.""")
s=s.replace("""  const [loyalty, receiptsPage, redemptions] = await Promise.all([
    api.myLoyalty(),
    api.myReceipts(undefined, 10),
    api.myRedemptions(),
  ]);
  return { loyalty, receiptsPage, redemptions };""","""  const [loyalty, receiptsPage, redemptions, limits] = await Promise.all([
    api.myLoyalty(),
    api.myReceipts(undefined, 10),
    api.myRedemptions(),
    // Sinir karti yardimci bilgidir; alinamazsa cuzdan yine acilir.
    api.myLimits().catch(() => null),
  ]);
  return { loyalty, receiptsPage, redemptions, limits };""")
s=s.replace("""          <LoyaltyCard loyalty={data.loyalty} />
""","""          <LoyaltyCard loyalty={data.loyalty} />
          {data.limits ? <LimitsCard limits={data.limits} /> : null}
""")
# voucher in redemptions list
s=s.replace("""                      <div className="mt-3 flex items-center justify-between text-xs text-ink/70">
                        <span>{formatDateTime(r.createdAt)}</span>""","""                      {r.voucher ? <VoucherDetails voucher={r.voucher} /> : null}

                      <div className="mt-3 flex items-center justify-between text-xs text-ink/70">
                        <span>{formatDateTime(r.createdAt)}</span>""")
s=s.replace("import { CopyButton }","import { VoucherDetails } from '../../components/ui/VoucherDetails.tsx';\nimport { CopyButton }")
open(p,'w',encoding='utf-8').write(s)
