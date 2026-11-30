import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { createContext } from './context';
import { createApp } from './app';
import { purgeOldResponseBodies } from './reports/retention';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const env = z
  .object({
    PORT: z.coerce.number().int().default(3000),
    DATA_DIR: z.string().default(path.join(root, 'data')),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),
    GOOGLE_SERVER_KEY: z.string().min(1).optional(),
    LOG_BODY_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
  })
  .parse(process.env);

const ctx = await createContext({
  dataDir: env.DATA_DIR,
  seedDir: path.join(root, 'data', 'seed'),
  pricingFile: path.join(root, 'data', 'pricing.json'),
  googleServerKey: env.GOOGLE_SERVER_KEY,
});

const purge = () =>
  purgeOldResponseBodies(ctx.googleLog, new Date(), env.LOG_BODY_RETENTION_DAYS).catch((err) => console.error('retention job failed', err));
await purge();
setInterval(purge, 24 * 60 * 60 * 1000).unref();

createApp(ctx, { corsOrigin: env.CORS_ORIGIN }).listen(env.PORT, () => {
  console.log(`LogisticManagement API on http://localhost:${env.PORT} (data: ${env.DATA_DIR})`);
  if (!env.GOOGLE_SERVER_KEY) console.warn('GOOGLE_SERVER_KEY is not set: route planning and place search will fail');
});
