import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, type AppContext } from '../src/context';
import { createApp } from '../src/app';

export const SEED_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data/seed');
export const PRICING_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data/pricing.json');
export const TEST_KEY = 'TEST-SERVER-KEY-should-never-be-logged';

export async function buildTestApp(overrides: { now?: () => Date; fetchImpl?: typeof fetch; pricingFile?: string } = {}) {
  const dataDir = await mkdtemp(path.join(tmpdir(), 'lgm-api-'));
  const ctx: AppContext = await createContext({
    dataDir,
    seedDir: SEED_DIR,
    pricingFile: overrides.pricingFile ?? PRICING_FILE,
    googleServerKey: TEST_KEY,
    now: overrides.now,
    fetchImpl: overrides.fetchImpl ?? (async () => new Response('{"error":"no fake fetch"}', { status: 599 })),
    retryDelayMs: 0,
  });
  return { app: createApp(ctx), ctx, dataDir };
}
