p='src/features/store/StorePage.tsx'
s=open(p,encoding='utf-8').read()
def rep(a,b,c=1):
    global s
    assert s.count(a)==c,(a,s.count(a))
    s=s.replace(a,b)
rep("import { formatDate, formatPoints } from '../../services/format.ts';\nimport type { Redemption, RewardOffer } from '../../services/types.ts';",
"import { formatDate, formatPoints } from '../../services/format.ts';\nimport type { Redemption, RewardOffer } from '../../services/types.ts';\nimport { parseSubscriberRef } from '../../services/validation.ts';")
rep("import { CopyButton } from '../../components/ui/CopyButton.tsx';","import { CopyButton } from '../../components/ui/CopyButton.tsx';\nimport { VoucherDetails } from '../../components/ui/VoucherDetails.tsx';")
rep("""  const [completed, setCompleted] = useState<Redemption | null>(null);""","""  const [completed, setCompleted] = useState<Redemption | null>(null);
  const [subscriberRef, setSubscriberRef] = useState('');
  const [subscriberError, setSubscriberError] = useState<string | null>(null);""")
rep("""    setRedeemError(null);
    setCompleted(null);
    setAttempt(""","""    setRedeemError(null);
    setCompleted(null);
    setSubscriberRef('');
    setSubscriberError(null);
    setAttempt(""")
rep("""    setAttempt(null);
    setRedeemError(null);
  }
""","""    setAttempt(null);
    setRedeemError(null);
    setSubscriberRef('');
    setSubscriberError(null);
  }
""")
rep("""    setRedeeming(true);
    setRedeemError(null);
    try {
      // Tekrar denemede ayni idempotencyKey kullanilir.
      const redemption = await api.redeemOffer(attempt.offer.id, {
        idempotencyKey: attempt.idempotencyKey,
      });
      keysRef.current!.forget(attempt.offer.id);
      setCompleted(redemption);
      setAttempt(null);""","""    let ref: string | undefined;
    if (attempt.offer.type === 'UTILITY_BILL') {
      const parsed = parseSubscriberRef(subscriberRef);
      if (!parsed.ok) {
        setSubscriberError(parsed.error);
        return;
      }
      ref = parsed.value;
    }
    setSubscriberError(null);
    setRedeeming(true);
    setRedeemError(null);
    try {
      // Tekrar denemede ayni idempotencyKey kullanilir.
      const redemption = await api.redeemOffer(attempt.offer.id, {
        idempotencyKey: attempt.idempotencyKey,
        ...(ref ? { subscriberRef: ref } : {}),
      });
      keysRef.current!.forget(attempt.offer.id);
      setCompleted(redemption);
      setAttempt(null);
      setSubscriberRef('');""")
rep("""          <div className="flex flex-wrap gap-3 text-xs">
            <Link to="/cuzdan\"""","""          {completed.voucher ? <VoucherDetails voucher={completed.voucher} /> : null}

          <div className="flex flex-wrap gap-3 text-xs">
            <Link to="/cuzdan\"""")
rep("""            {redeemError ? <ErrorAlert message={redeemError} /> : null}
""","""            {attempt.offer.type === 'UTILITY_BILL' ? <SubscriberField value={subscriberRef} error={subscriberError} onChange={setSubscriberRef} /> : null}

            {redeemError ? <ErrorAlert message={redeemError} /> : null}
""")
rep("""export function StorePage() {""","""/** Abone/tesisat no alani: numara saklanmaz, yalniz son 4 hane maske olarak gosterilir. */
export function SubscriberField({
  value,
  error,
  onChange,
}: {
  value: string;
  error: string | null;
  onChange: (next: string) => void;
}) {
  return (
    <div>
      <label htmlFor="subscriber-ref" className="block text-sm font-medium text-deep">
        Abone / tesisat no
      </label>
      <input
        id="subscriber-ref"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={24}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby="subscriber-ref-help"
        placeholder="6-20 rakam"
        className="mt-1.5 w-full rounded-2xl border border-ink/15 bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
      />
      <p id="subscriber-ref-help" className="mt-1 text-xs text-ink/75">
        Numaranız saklanmaz, yalnız son 4 hane gösterilir.
      </p>
      {error ? (
        <p role="alert" className="mt-1 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function StorePage() {""")
rep("""            Doğrulanmış organik atık teslimlerinden kazandığınız puanlarla tek kullanımlık indirim kodları alın.""","""            Doğrulanmış organik atık teslimlerinden kazandığınız puanlarla indirim kodu, hediye çeki veya fatura
            indirimi kuponu alın. Kuponu partner kendi sisteminde uygular; WASTE nakit ödemez.""")
open(p,'w',encoding='utf-8').write(s)
