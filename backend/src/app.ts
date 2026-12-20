import cookieParser from 'cookie-parser';
import express from 'express';
import type { ErrorRequestHandler, Express } from 'express';
import { loadSession } from './middleware/auth.ts';
import { createWasteRouter, type WasteRouterOptions } from './modules/waste/routes.ts';
import { errorHandler, notFoundHandler } from './middleware/error.ts';
import { createAuthRouter } from './modules/auth/routes.ts';
import type { AuthRouterOptions } from './modules/auth/routes.ts';
import { AppError } from './shared/errors.ts';
import { createRewardsRouter } from './modules/rewards/routes.ts';
import { adminRouter } from './modules/admin/routes.ts';
import { createScaleRouter } from './modules/scale/routes.ts';
import { createPriorityRouter } from './modules/priority/routes.ts';
import { createLedgerRouter, type LedgerRouterOptions } from './modules/ledger/routes.ts';
import { createPartnerRouter } from './modules/partner/routes.ts';
import { createOrgsRouter } from './modules/orgs/routes.ts';
import { parseTrustProxy } from './shared/trust-proxy.ts';
import type { CollectionPriorityCalculator } from './modules/priority/types.ts';

export interface AppOptions
  extends AuthRouterOptions,
    WasteRouterOptions,
    Omit<LedgerRouterOptions, 'now'> {
  scaleDeviceKey?: string;
  scaleReadingLimit?: number;
  collectionPriorityCalculator?: CollectionPriorityCalculator;
  clock?: () => Date;
  partnerDemoKey?: string;
  partnerRedeemLimit?: number;
  /** Express `trust proxy` degeri (TRUST_PROXY ile ayni bicim); verilmezse ortam degiskeni, o da yoksa kapali. */
  trustProxy?: string;
}

// JSON parser hatasinin ham govdesi parola icerebilir; hata loguna tasima.
const handleJsonError: ErrorRequestHandler = (error: unknown, _req, _res, next) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    next(new AppError(400, 'VALIDATION_ERROR', 'Geçerli bir JSON gövdesi gönderin.'));
    return;
  }
  next(error);
};

/**
 * Uygulama fabrikasi. Moduller V1'den itibaren buraya baglanir:
 *   api.use('/auth', authRouter); api.use('/deposits', depositsRouter); ...
 */
export function createApp(options: AppOptions = {}): Express {
  const app = express();
  // trust proxy varsayilan KAPALI: Vite proxy'si (xfwd yok) istemcinin X-Forwarded-For basligini
  // oldugu gibi iletir; guvenmek limit atlatmaya yol acar (security-auditor N-9). Ters vekil arkasinda
  // TRUST_PROXY ile (atlama sayisi ya da CIDR) bilincli acilir; bkz. docs/olcek.md.
  app.set('trust proxy', parseTrustProxy(options.trustProxy ?? process.env.TRUST_PROXY));
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(handleJsonError);
  app.use(cookieParser());

  const api = express.Router();
  api.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  api.use(loadSession);
  api.use('/auth', createAuthRouter(options));
  api.use(createWasteRouter(options));
  api.use(createRewardsRouter({ now: options.clock }));
  api.use(
    createPartnerRouter({
      now: options.clock,
      demoKey: options.partnerDemoKey,
      limit: options.partnerRedeemLimit,
    }),
  );
  api.use(
    createLedgerRouter({
      now: options.clock,
      publicStatsPath: options.publicStatsPath,
      transparencyLimit: options.transparencyLimit,
      transparencyWindowMs: options.transparencyWindowMs,
      sealOnRequest: options.sealOnRequest,
    }),
  );
  api.use(createOrgsRouter({ now: options.clock }));
  api.use(adminRouter);
  api.use(
    createPriorityRouter({
      calculate: options.collectionPriorityCalculator,
      now: options.clock,
    }),
  );
  api.use(
    createScaleRouter({
      deviceKey: options.scaleDeviceKey ?? process.env.SCALE_DEVICE_KEY,
      readingLimit: options.scaleReadingLimit,
    }),
  );

  app.use('/api/v1', api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
