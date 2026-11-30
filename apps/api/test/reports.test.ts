import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildTestApp } from './helpers';
import { purgeOldResponseBodies } from '../src/reports/retention';
import type { GoogleApiCall } from '../src/domain/schemas';

let t: Awaited<ReturnType<typeof buildTestApp>>;
let seq = 0;

function call(over: Partial<GoogleApiCall>): GoogleApiCall {
  seq++;
  return {
    id: `c${seq}`,
    calledAt: '2026-11-10T03:00:00.000Z',
    tripId: null,
    api: 'ROUTE_MATRIX',
    sku: 'Routes: Compute Route Matrix Essentials',
    billableUnits: 36,
    method: 'POST',
    url: 'https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix',
    fieldMask: 'originIndex',
    requestBody: { origins: [] },
    responseBody: [{ originIndex: 0 }],
    httpStatus: 200,
    latencyMs: 120,
    error: null,
    ...over,
  };
}

beforeEach(async () => {
  t = await buildTestApp({ now: () => new Date('2026-11-29T03:00:00.000Z') });
});

describe('GET /reports/google-usage', () => {
  it('TC-RP-01 sums billable units per SKU, subtracts the free cap and prices the rest', async () => {
    await t.ctx.googleLog.append(call({ billableUnits: 12000 }));
    await t.ctx.googleLog.append(call({ api: 'COMPUTE_ROUTES', sku: 'Routes: Compute Routes Essentials', billableUnits: 1 }));
    await t.ctx.googleLog.append(call({ billableUnits: 36, httpStatus: 400, error: 'bad' })); // failed calls are not billed
    await t.ctx.googleLog.append(call({ billableUnits: 99999, calledAt: '2026-10-31T23:00:00.000Z' })); // other month

    const res = await request(t.app).get('/reports/google-usage?month=2026-11');

    expect(res.status).toBe(200);
    expect(res.body.month).toBe('2026-11');
    const matrix = res.body.rows.find((r: { sku: string }) => r.sku === 'Routes: Compute Route Matrix Essentials');
    expect(matrix).toMatchObject({ calls: 1, units: 12000, freePerMonth: 10000, billableUnits: 2000, pricePer1000: 5, costUsd: 10 });
    const routes = res.body.rows.find((r: { sku: string }) => r.sku === 'Routes: Compute Routes Essentials');
    expect(routes).toMatchObject({ units: 1, billableUnits: 0, costUsd: 0 });
    expect(res.body.totalUsd).toBe(10);
    expect(res.body.failedCalls).toBe(1);
  });

  it('TC-RP-02 costs nothing while under the free caps', async () => {
    await t.ctx.googleLog.append(call({ billableUnits: 36 }));
    const res = await request(t.app).get('/reports/google-usage?month=2026-11');
    expect(res.body.totalUsd).toBe(0);
  });

  it('defaults to the current month and validates the format', async () => {
    expect((await request(t.app).get('/reports/google-usage')).body.month).toBe('2026-11');
    expect((await request(t.app).get('/reports/google-usage?month=11-2026')).status).toBe(400);
  });

  it('TC-RP-04 uses the prices from the pricing file', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'lgm-pricing-'));
    const file = path.join(dir, 'pricing.json');
    await writeFile(
      file,
      JSON.stringify({ currency: 'USD', checkedAt: '2026-12-01', source: 'x', skus: { 'Routes: Compute Route Matrix Essentials': { pricePer1000: 8, freePerMonth: 0 } } }),
    );
    const t2 = await buildTestApp({ pricingFile: file, now: () => new Date('2026-11-29T03:00:00.000Z') });
    await t2.ctx.googleLog.append(call({ billableUnits: 500 }));

    const res = await request(t2.app).get('/reports/google-usage?month=2026-11');

    expect(res.body.totalUsd).toBe(4);
  });
});

describe('google call log', () => {
  it('lists calls newest first without bodies and filters by trip and api', async () => {
    await t.ctx.googleLog.append(call({ id: 'a', calledAt: '2026-11-01T00:00:00.000Z', tripId: 1 }));
    await t.ctx.googleLog.append(call({ id: 'b', calledAt: '2026-11-02T00:00:00.000Z', tripId: 1, api: 'COMPUTE_ROUTES', sku: 'Routes: Compute Routes Essentials' }));
    await t.ctx.googleLog.append(call({ id: 'c', calledAt: '2026-11-03T00:00:00.000Z', tripId: 2 }));

    const all = await request(t.app).get('/google-calls?from=2026-11-01&to=2026-11-30');
    expect(all.body.items.map((x: { id: string }) => x.id)).toEqual(['c', 'b', 'a']);
    expect(all.body.items[0]).not.toHaveProperty('responseBody');
    expect(all.body.items[0]).not.toHaveProperty('requestBody');

    const trip1 = await request(t.app).get('/google-calls?from=2026-11-01&to=2026-11-30&tripId=1&api=ROUTE_MATRIX');
    expect(trip1.body.items.map((x: { id: string }) => x.id)).toEqual(['a']);
  });

  it('shows one call with request and response bodies', async () => {
    await t.ctx.googleLog.append(call({ id: 'x1', calledAt: '2026-10-05T00:00:00.000Z' }));
    const res = await request(t.app).get('/google-calls/x1');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 'x1', requestBody: { origins: [] }, responseBody: [{ originIndex: 0 }] });
    expect((await request(t.app).get('/google-calls/nope')).status).toBe(404);
  });
});

describe('retention', () => {
  it('TC-RP-03 drops response bodies older than N days but keeps the lines and the totals', async () => {
    await t.ctx.googleLog.append(call({ id: 'old', calledAt: '2026-10-01T00:00:00.000Z', billableUnits: 11000 }));
    await t.ctx.googleLog.append(call({ id: 'new', calledAt: '2026-11-20T00:00:00.000Z' }));
    const before = (await request(t.app).get('/reports/google-usage?month=2026-10')).body;

    await purgeOldResponseBodies(t.ctx.googleLog, new Date('2026-11-29T00:00:00.000Z'), 30);

    const [old] = await t.ctx.googleLog.readMonth('2026-10');
    expect(old).toMatchObject({ id: 'old', responseBody: null, responseBodyPurged: true, billableUnits: 11000 });
    const [fresh] = await t.ctx.googleLog.readMonth('2026-11');
    expect(fresh!.responseBody).toEqual([{ originIndex: 0 }]);
    const after = (await request(t.app).get('/reports/google-usage?month=2026-10')).body;
    expect(after).toEqual(before);
  });
});
