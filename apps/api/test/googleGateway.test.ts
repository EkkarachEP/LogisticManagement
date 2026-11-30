import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { GoogleGateway } from '../src/google/googleGateway';
import { JsonlLog } from '../src/storage/jsonlLog';
import { GoogleApiError } from '../src/http/errors';
import type { GoogleApiCall } from '../src/domain/schemas';
import { createFakeFetch, matrixResponder, routesResponder } from './fakeFetch';

const KEY = 'TEST-SERVER-KEY-should-never-be-logged';
const NOW = new Date('2026-11-29T03:00:00.000Z');
const W = { latitude: 13.668, longitude: 100.634 };
const P1 = { latitude: 13.8166, longitude: 100.5612 };
const P2 = { latitude: 13.7462, longitude: 100.5347 };

let fake: ReturnType<typeof createFakeFetch>;
let log: JsonlLog<GoogleApiCall>;
let gw: GoogleGateway;

beforeEach(async () => {
  fake = createFakeFetch();
  log = new JsonlLog<GoogleApiCall>(path.join(await mkdtemp(path.join(tmpdir(), 'lgm-gw-')), 'calls'));
  gw = new GoogleGateway({ apiKey: KEY, log, now: () => NOW, fetchImpl: fake.fetchImpl, retryDelayMs: 0 });
});

const logged = () => log.readMonth('2026-11');

describe('computeRouteMatrix', () => {
  it('TC-GG-01 sends DRIVE + TRAFFIC_UNAWARE with a fixed field mask and the key in a header', async () => {
    fake.on('computeRouteMatrix', matrixResponder([[0, 10], [11, 0]]));

    await gw.computeRouteMatrix([W, P1]);

    const call = fake.calls[0]!;
    expect(call.url).toBe('https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix');
    expect(call.method).toBe('POST');
    expect(call.headers['x-goog-api-key']).toBe(KEY);
    expect(call.headers['x-goog-fieldmask']).toBe('originIndex,destinationIndex,distanceMeters,duration,condition,status');
    expect(call.body).toMatchObject({ travelMode: 'DRIVE', routingPreference: 'TRAFFIC_UNAWARE' });
    expect((call.body as { origins: unknown[] }).origins[0]).toEqual({
      waypoint: { location: { latLng: { latitude: 13.668, longitude: 100.634 } } },
    });
  });

  it('TC-GG-02 bills origins × destinations elements on the Essentials SKU and logs one line', async () => {
    fake.on('computeRouteMatrix', matrixResponder([[0, 1, 2], [3, 0, 4], [5, 6, 0]]));

    await gw.computeRouteMatrix([W, P1, P2], { tripId: null });

    const lines = await logged();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      api: 'ROUTE_MATRIX',
      sku: 'Routes: Compute Route Matrix Essentials',
      billableUnits: 9,
      httpStatus: 200,
      calledAt: NOW.toISOString(),
      error: null,
    });
  });

  it('returns a square table indexed by point, null for no route, 0 on the diagonal', async () => {
    fake.on('computeRouteMatrix', matrixResponder([[0, 1200, null], [1300, 0, 900], [2000, 1000, 0]]));

    const m = await gw.computeRouteMatrix([W, P1, P2]);

    expect(m.distances).toEqual([[0, 1200, null], [1300, 0, 900], [2000, 1000, 0]]);
    expect(m.durations[0]![1]).toBe(120);
  });
});

describe('computeRoutes', () => {
  it('TC-GG-03 sends stops in the given order, never asks Google to optimize, and returns legs', async () => {
    fake.on('computeRoutes', routesResponder());

    const route = await gw.computeRoutes(W, [P2, P1], W, { tripId: 7 });

    const call = fake.calls[0]!;
    expect(call.url).toBe('https://routes.googleapis.com/directions/v2:computeRoutes');
    expect(call.headers['x-goog-fieldmask']).toBe(
      'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.legs.distanceMeters,routes.legs.duration',
    );
    const body = call.body as Record<string, unknown>;
    expect(body).not.toHaveProperty('optimizeWaypointOrder');
    expect(body).toMatchObject({ travelMode: 'DRIVE', routingPreference: 'TRAFFIC_UNAWARE' });
    expect(body.origin).toEqual(body.destination);
    expect(body.intermediates).toEqual([
      { location: { latLng: P2 } },
      { location: { latLng: P1 } },
    ]);
    expect(route.legs).toHaveLength(3);
    expect(route.encodedPolyline).toBe('u{~vFvyys@fS]');
    expect((await logged())[0]).toMatchObject({ api: 'COMPUTE_ROUTES', sku: 'Routes: Compute Routes Essentials', billableUnits: 1, tripId: 7 });
  });
});

describe('places', () => {
  it('TC-GG-05 autocomplete sends the session token, Thai language and Thailand region', async () => {
    fake.on('places:autocomplete', () => ({
      status: 200,
      body: {
        suggestions: [
          {
            placePrediction: {
              placeId: 'ChIJxyz123',
              text: { text: 'เซ็นทรัล ลาดพร้าว, กรุงเทพฯ' },
              structuredFormat: { mainText: { text: 'เซ็นทรัล ลาดพร้าว' }, secondaryText: { text: 'กรุงเทพฯ' } },
            },
          },
        ],
      },
    }));

    const out = await gw.autocomplete('เซ็นทรัล', 'session-1');

    const call = fake.calls[0]!;
    expect(call.url).toBe('https://places.googleapis.com/v1/places:autocomplete');
    expect(call.body).toMatchObject({ input: 'เซ็นทรัล', sessionToken: 'session-1', languageCode: 'th', includedRegionCodes: ['th'] });
    expect(out).toEqual([{ placeId: 'ChIJxyz123', mainText: 'เซ็นทรัล ลาดพร้าว', secondaryText: 'กรุงเทพฯ' }]);
    expect((await logged())[0]).toMatchObject({ api: 'PLACES_AUTOCOMPLETE', sku: 'Places: Autocomplete Requests', billableUnits: 1 });
  });

  it('TC-GG-04 place details asks only for id, formattedAddress, location (never displayName or *)', async () => {
    fake.on('/v1/places/', () => ({
      status: 200,
      body: { id: 'ChIJxyz123', formattedAddress: '1693 ถนนพหลโยธิน', location: { latitude: 13.8166, longitude: 100.5612 } },
    }));

    const out = await gw.placeDetails('ChIJxyz123', 'session-1');

    const call = fake.calls[0]!;
    expect(call.method).toBe('GET');
    expect(call.url).toBe('https://places.googleapis.com/v1/places/ChIJxyz123?sessionToken=session-1&languageCode=th');
    expect(call.headers['x-goog-fieldmask']).toBe('id,formattedAddress,location');
    expect(out).toEqual({ placeId: 'ChIJxyz123', formattedAddress: '1693 ถนนพหลโยธิน', latitude: 13.8166, longitude: 100.5612 });
    expect((await logged())[0]).toMatchObject({ api: 'PLACE_DETAILS', sku: 'Places: Place Details Essentials' });
  });
});

describe('reverseGeocode', () => {
  it('returns the first result and TC-GG-06 keeps the key out of the logged URL', async () => {
    fake.on('geocode/json', () => ({
      status: 200,
      body: {
        status: 'OK',
        results: [{ formatted_address: '1693 ถนนพหลโยธิน', place_id: 'ChIJabc', geometry: { location: { lat: 13.8166, lng: 100.5612 } } }],
      },
    }));

    const out = await gw.reverseGeocode(13.8166, 100.5612);

    expect(fake.calls[0]!.url).toContain(`key=${KEY}`);
    expect(out).toEqual({ formattedAddress: '1693 ถนนพหลโยธิน', placeId: 'ChIJabc', latitude: 13.8166, longitude: 100.5612 });
    const line = (await logged())[0]!;
    expect(line.url).not.toContain('key=');
    expect(line).toMatchObject({ api: 'GEOCODING', sku: 'Geocoding', billableUnits: 1 });
  });

  it('returns null when Google finds nothing', async () => {
    fake.on('geocode/json', () => ({ status: 200, body: { status: 'ZERO_RESULTS', results: [] } }));
    expect(await gw.reverseGeocode(0, 0)).toBeNull();
  });
});

describe('logging, errors and retry', () => {
  it('TC-GG-06 never writes the key anywhere in the log', async () => {
    fake.on('computeRouteMatrix', matrixResponder([[0, 1], [1, 0]]));
    fake.on('geocode/json', () => ({ status: 200, body: { status: 'ZERO_RESULTS', results: [] } }));
    await gw.computeRouteMatrix([W, P1]);
    await gw.reverseGeocode(1, 1);

    expect(JSON.stringify(await logged())).not.toContain(KEY);
  });

  it('TC-GG-07 logs failed calls with status, error and latency', async () => {
    fake.enqueue({ status: 400, body: { error: { message: 'bad request' } } });

    await expect(gw.computeRouteMatrix([W, P1])).rejects.toBeInstanceOf(GoogleApiError);

    const [line] = await logged();
    expect(line).toMatchObject({ httpStatus: 400, api: 'ROUTE_MATRIX' });
    expect(line!.error).toContain('400');
    expect(typeof line!.latencyMs).toBe('number');
    expect(line!.responseBody).toEqual({ error: { message: 'bad request' } });
  });

  it('TC-GG-08 retries once on 5xx and logs both attempts', async () => {
    fake.enqueue({ status: 503, body: {} });
    fake.on('computeRouteMatrix', matrixResponder([[0, 1], [1, 0]]));

    await gw.computeRouteMatrix([W, P1]);

    expect(fake.calls).toHaveLength(2);
    expect((await logged()).map((l) => l.httpStatus)).toEqual([503, 200]);
  });

  it('TC-GG-08 retries once on a network error', async () => {
    fake.enqueue({ networkError: true });
    fake.on('computeRouteMatrix', matrixResponder([[0, 1], [1, 0]]));

    await gw.computeRouteMatrix([W, P1]);

    expect((await logged()).map((l) => l.httpStatus)).toEqual([null, 200]);
  });

  it('TC-GG-08 gives up after the second 5xx', async () => {
    fake.enqueue({ status: 500, body: {} }, { status: 500, body: {} });
    await expect(gw.computeRouteMatrix([W, P1])).rejects.toBeInstanceOf(GoogleApiError);
    expect(fake.calls).toHaveLength(2);
  });

  it('TC-GG-08 does not retry a 4xx', async () => {
    fake.enqueue({ status: 403, body: {} });
    await expect(gw.computeRouteMatrix([W, P1])).rejects.toBeInstanceOf(GoogleApiError);
    expect(fake.calls).toHaveLength(1);
  });

  it('fails fast without calling Google when no server key is configured', async () => {
    const noKey = new GoogleGateway({ apiKey: undefined, log, now: () => NOW, fetchImpl: fake.fetchImpl });
    await expect(noKey.computeRouteMatrix([W, P1])).rejects.toThrow(/GOOGLE_SERVER_KEY/);
    expect(fake.calls).toHaveLength(0);
  });
});
