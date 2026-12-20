import type { RequestHandler } from 'express';
import { redeemVoucherInSchema } from './schemas.ts';
import { redeemVoucher } from './service.ts';

export function createPartnerControllers(now: () => Date) {
  const postRedeemVoucher: RequestHandler = async (req, res) => {
    const { code, subscriberRef } = redeemVoucherInSchema.parse(req.body);
    res.json(await redeemVoucher(res.locals.partnerId as string, code, subscriberRef, now()));
  };
  return { postRedeemVoucher };
}
