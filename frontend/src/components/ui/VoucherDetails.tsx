import { formatDate } from '../../services/format.ts';
import type { Voucher } from '../../services/types.ts';

const tryFormat = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 2 });

/** Partner kuponu ayrintisi: tutar, son gecerlilik, varsa abone maskesi. Duz metin render edilir. */
export function VoucherDetails({ voucher }: { voucher: Voucher }) {
  return (
    <div className="mt-3 space-y-1 text-xs text-ink/80">
      <p>
        Kupon tutarı: <strong className="text-deep">{tryFormat.format(voucher.faceValueTry)}</strong> · Son geçerlilik:{' '}
        {formatDate(voucher.expiresAt)}
      </p>
      {voucher.subscriberMask ? <p>Abone no: {voucher.subscriberMask}</p> : null}
      <p>Kuponu partner kendi sisteminde uygular; WASTE nakit ödemez.</p>
    </div>
  );
}
