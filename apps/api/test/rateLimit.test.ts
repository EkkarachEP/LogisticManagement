import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './helpers';
import { createApp } from '../src/app';
import { createFakeFetch } from './fakeFetch';

describe('rate limit on endpoints that call Google', () => {
  it('returns 429 after the per-minute limit and does not call Google', async () => {
    const fake = createFakeFetch();
    fake.on('geocode/json', () => ({ status: 200, body: { status: 'ZERO_RESULTS', results: [] } }));
    const { ctx } = await buildTestApp({ fetchImpl: fake.fetchImpl });
    const app = createApp(ctx, { googleRateLimitPerMinute: 3 });

    for (let i = 0; i < 3; i++) expect((await request(app).get('/geocode/reverse?lat=1&lng=1')).status).toBe(200);
    const blocked = await request(app).get('/geocode/reverse?lat=1&lng=1');

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(fake.calls).toHaveLength(3);
  });

  it('does not limit endpoints that never call Google', async () => {
    const { ctx } = await buildTestApp();
    const app = createApp(ctx, { googleRateLimitPerMinute: 1 });
    for (let i = 0; i < 5; i++) expect((await request(app).get('/locations')).status).toBe(200);
  });
});
