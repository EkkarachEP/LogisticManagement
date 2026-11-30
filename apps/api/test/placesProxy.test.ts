import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './helpers';
import { createFakeFetch } from './fakeFetch';

let fake: ReturnType<typeof createFakeFetch>;
let t: Awaited<ReturnType<typeof buildTestApp>>;

beforeEach(async () => {
  fake = createFakeFetch();
  fake.on('places:autocomplete', () => ({
    status: 200,
    body: { suggestions: [{ placePrediction: { placeId: 'P1', structuredFormat: { mainText: { text: 'ร้าน A' }, secondaryText: { text: 'กรุงเทพฯ' } } } }] },
  }));
  fake.on('/v1/places/', () => ({ status: 200, body: { id: 'P1', formattedAddress: 'ที่อยู่ A', location: { latitude: 13.7, longitude: 100.5 } } }));
  fake.on('geocode/json', () => ({
    status: 200,
    body: { status: 'OK', results: [{ formatted_address: 'ที่อยู่ B', place_id: 'P2', geometry: { location: { lat: 13.8, lng: 100.6 } } }] },
  }));
  t = await buildTestApp({ fetchImpl: fake.fetchImpl });
});

describe('places proxy', () => {
  it('POST /places/autocomplete returns suggestions', async () => {
    const res = await request(t.app).post('/places/autocomplete').send({ input: 'ร้าน', sessionToken: 's-1' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ placeId: 'P1', mainText: 'ร้าน A', secondaryText: 'กรุงเทพฯ' }]);
  });

  it('rejects an empty input or missing session token without calling Google', async () => {
    expect((await request(t.app).post('/places/autocomplete').send({ input: '', sessionToken: 's' })).status).toBe(400);
    expect((await request(t.app).post('/places/autocomplete').send({ input: 'abc' })).status).toBe(400);
    expect(fake.calls).toHaveLength(0);
  });

  it('GET /places/:placeId returns address and coordinates', async () => {
    const res = await request(t.app).get('/places/P1?sessionToken=s-1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ placeId: 'P1', formattedAddress: 'ที่อยู่ A', latitude: 13.7, longitude: 100.5 });
    expect(fake.calls[0]!.url).toContain('sessionToken=s-1');
  });

  it('GET /geocode/reverse returns the address of a map click', async () => {
    const res = await request(t.app).get('/geocode/reverse?lat=13.8&lng=100.6');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ result: { formattedAddress: 'ที่อยู่ B', placeId: 'P2', latitude: 13.8, longitude: 100.6 } });
  });

  it('rejects out-of-range coordinates', async () => {
    expect((await request(t.app).get('/geocode/reverse?lat=200&lng=100')).status).toBe(400);
    expect(fake.calls).toHaveLength(0);
  });
});
