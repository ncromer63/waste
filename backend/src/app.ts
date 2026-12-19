import cookieParser from 'cookie-parser';
import express from 'express';
import type { Express } from 'express';
import { loadSession } from './middleware/auth.ts';
import { wasteRouter } from './modules/waste/routes.ts';
import { errorHandler, notFoundHandler } from './middleware/error.ts';

/**
 * Uygulama fabrikasi. Moduller V1'den itibaren buraya baglanir:
 *   api.use('/auth', authRouter); api.use('/deposits', depositsRouter); ...
 */
export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  const api = express.Router();
  api.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  api.use(loadSession);
  // V1: modul router'lari buraya.
  api.use(wasteRouter);

  app.use('/api/v1', api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
