import express from 'express';
import type { AppContext } from './context';
import { errorHandler } from './http/errors';
import { rateLimit } from './http/rateLimit';
import { locationsRouter } from './routes/locations';
import { vehiclesRouter } from './routes/vehicles';
import { placesRouter } from './routes/places';
import { tripsRouter } from './routes/trips';
import { reportsRouter } from './routes/reports';

export function createApp(ctx: AppContext, opts: { corsOrigin?: string; googleRateLimitPerMinute?: number } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  const googleLimit = rateLimit(opts.googleRateLimitPerMinute ?? 60);
  app.use(['/trips/plan', '/places', '/geocode'], googleLimit);
  app.use(/^\/trips\/\d+\/route$/, googleLimit);

  if (opts.corsOrigin) {
    const origin = opts.corsOrigin;
    app.use((req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') return void res.sendStatus(204);
      next();
    });
  }

  app.get('/health', (_req, res) => void res.json({ status: 'ok' }));
  app.use('/locations', locationsRouter(ctx));
  app.use('/vehicles', vehiclesRouter(ctx));
  app.use(placesRouter(ctx));
  app.use('/trips', tripsRouter(ctx));
  app.use(reportsRouter(ctx));

  app.use((_req, res) => void res.status(404).json({ error: { code: 'NOT_FOUND', message: 'route not found' } }));
  app.use(errorHandler);
  return app;
}
