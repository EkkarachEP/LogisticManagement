import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './helpers';
import { createFakeFetch, matrixResponder, routesResponder } from './fakeFetch';

// Seed: warehouses 1, 2, 3 · customers 4..9 · vehicle 1 → home warehouse 1, vehicle 2 → warehouse 2.
// Matrix index 0 = warehouse, then the stops in the order they were sent.
const TABLE = [
  //  W     #4    #5    #6
  [0, 9000, 5000, 2000],
  [9000, 0, 3000, 8000],
  [5000, 3000, 0, 4000],
  [2000, 8000, 4000, 0],
];

let fake: ReturnType<typeof createFakeFetch>;
let t: Awaited<ReturnType<typeof buildTestApp>>;
let clock: Date;

beforeEach(async () => {
  fake = createFakeFetch();
  fake.on('computeRouteMatrix', matrixResponder(TABLE));
  fake.on('computeRoutes', routesResponder());
  clock = new Date('2026-11-29T03:00:00.000Z');
  t = await buildTestApp({ fetchImpl: fake.fetchImpl, now: () => clock });
});

const plan = (body: object) => request(t.app).post('/trips/plan').send(body);
const matrixCalls = () => fake.calls.filter((c) => c.url.includes('computeRouteMatrix'));
const routeCalls = () => fake.calls.filter((c) => c.url.includes('directions/v2:computeRoutes'));

describe('POST /trips/plan', () => {
  it('TC-PL-01 orders stops by nearest neighbor, returns the route and saves the trip', async () => {
    const res = await plan({ vehicleId: 1, locationIds: [4, 5, 6] });

    expect(res.status).toBe(201);
    expect(res.body.stops.map((s: { location: { id: number } }) => s.location.id)).toEqual([6, 5, 4]);
    expect(res.body.stops.map((s: { legDistanceMeters: number }) => s.legDistanceMeters)).toEqual([2000, 4000, 3000]);
    expect(res.body.stops.map((s: { sequenceNumber: number }) => s.sequenceNumber)).toEqual([1, 2, 3]);
    expect(res.body.returnLegDistanceMeters).toBe(9000);
    expect(res.body.totalDistanceMeters).toBe(18000);
    expect(res.body.totalDurationSeconds).toBe(1800);
    expect(res.body.encodedPolyline).toBe('u{~vFvyys@fS]');
    expect(res.body.warehouse.id).toBe(1);

    const saved = t.ctx.stores.trips.get(res.body.id)!;
    expect(saved).toMatchObject({ vehicleId: 1, warehouseLocationId: 1, tripDate: '2026-11-29', totalDistanceMeters: 18000 });
    expect(saved.stops.map((s) => s.locationId)).toEqual([6, 5, 4]);
    expect(saved).not.toHaveProperty('encodedPolyline'); // Q1/Q3: do not keep Google route content

    // Compute Routes gets the stops in our order, starting and ending at the warehouse.
    const body = routeCalls()[0]!.body as { origin: unknown; destination: unknown; intermediates: { location: { latLng: { latitude: number } } }[] };
    expect(body.origin).toEqual(body.destination);
    expect(body.intermediates.map((i) => i.location.latLng.latitude)).toEqual([13.6467, 13.7462, 13.8166]);
  });

  it('TC-PL-02 uses the vehicle home warehouse when none is given', async () => {
    const res = await plan({ vehicleId: 2, locationIds: [4] });

    expect(res.body.warehouse.id).toBe(2);
    const origins = (matrixCalls()[0]!.body as { origins: { waypoint: { location: { latLng: { latitude: number } } } }[] }).origins;
    expect(origins[0]!.waypoint.location.latLng.latitude).toBe(13.728);
  });

  it('TC-PL-03 starts and ends at the warehouse the user picked', async () => {
    const res = await plan({ vehicleId: 1, warehouseId: 3, locationIds: [4] });
    expect(res.status).toBe(201);
    expect(res.body.warehouse.id).toBe(3);
    expect(t.ctx.stores.trips.get(res.body.id)!.warehouseLocationId).toBe(3);
  });

  it.each([
    ['TC-PL-04 no stops', { vehicleId: 1, locationIds: [] }],
    ['TC-PL-05 six stops', { vehicleId: 1, locationIds: [4, 5, 6, 7, 8, 9] }],
    ['TC-PL-06 duplicate stop', { vehicleId: 1, locationIds: [4, 4] }],
    ['TC-PL-07 warehouse as a stop', { vehicleId: 1, locationIds: [2, 4] }],
    ['TC-PL-08 unknown stop', { vehicleId: 1, locationIds: [4, 999] }],
    ['warehouseId that is not a warehouse', { vehicleId: 1, warehouseId: 4, locationIds: [5] }],
  ])('%s → 400 without calling Google', async (_name, body) => {
    const res = await plan(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
    expect(fake.calls).toHaveLength(0);
  });

  it('TC-PL-08 rejects an inactive stop', async () => {
    await request(t.app).patch('/locations/5').send({ isActive: false });
    const res = await plan({ vehicleId: 1, locationIds: [4, 5] });
    expect(res.status).toBe(400);
    expect(fake.calls).toHaveLength(0);
  });

  it('TC-PL-09 unknown or inactive vehicle → 404', async () => {
    expect((await plan({ vehicleId: 999, locationIds: [4] })).status).toBe(404);
    await request(t.app).patch('/vehicles/1').send({ isActive: false });
    expect((await plan({ vehicleId: 1, locationIds: [4] })).status).toBe(404);
    expect(fake.calls).toHaveLength(0);
  });

  it('TC-PL-10 Google failing twice → 502, no trip saved, both attempts logged', async () => {
    fake.enqueue({ status: 500, body: {} }, { status: 500, body: {} });

    const res = await plan({ vehicleId: 1, locationIds: [4, 5] });

    expect(res.status).toBe(502);
    expect(t.ctx.stores.trips.all()).toHaveLength(0);
    expect(await t.ctx.googleLog.readMonth('2026-11')).toHaveLength(2);
  });

  it('TC-PL-11 a stop with no road to it → 422, no trip saved', async () => {
    fake.calls.length = 0;
    const blocked = createFakeFetch();
    blocked.on('computeRouteMatrix', matrixResponder([[0, null], [3000, 0]]));
    const t2 = await buildTestApp({ fetchImpl: blocked.fetchImpl, now: () => clock });

    const res = await request(t2.app).post('/trips/plan').send({ vehicleId: 1, locationIds: [4] });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('NO_ROUTE');
    expect(t2.ctx.stores.trips.all()).toHaveLength(0);
  });

  it('TC-PL-12 tags the Google calls of the plan with the saved trip id', async () => {
    const res = await plan({ vehicleId: 1, locationIds: [4, 5, 6] });

    const lines = await t.ctx.googleLog.readMonth('2026-11');
    expect(lines.map((l) => [l.api, l.tripId])).toEqual([
      ['ROUTE_MATRIX', res.body.id],
      ['COMPUTE_ROUTES', res.body.id],
    ]);
    expect(lines[0]!.billableUnits).toBe(16);
  });
});

describe('trip history', () => {
  it('TC-HI-01 filters by date range and vehicle, newest first', async () => {
    clock = new Date('2026-11-27T03:00:00.000Z');
    const a = (await plan({ vehicleId: 1, locationIds: [4] })).body;
    clock = new Date('2026-11-28T03:00:00.000Z');
    const b = (await plan({ vehicleId: 2, locationIds: [4] })).body;
    clock = new Date('2026-11-29T03:00:00.000Z');
    const c = (await plan({ vehicleId: 1, locationIds: [5] })).body;

    const all = await request(t.app).get('/trips');
    expect(all.body.items.map((x: { id: number }) => x.id)).toEqual([c.id, b.id, a.id]);

    const v1 = await request(t.app).get('/trips?vehicleId=1&from=2026-11-28&to=2026-11-29');
    expect(v1.body.items.map((x: { id: number }) => x.id)).toEqual([c.id]);
    expect(v1.body.items[0]).toMatchObject({ vehicle: { id: 1 }, warehouse: { id: 1 }, stopCount: 1 });
  });

  it('uses the Bangkok date for tripDate', async () => {
    clock = new Date('2026-11-29T20:00:00.000Z'); // 03:00 on 30 Nov in Bangkok
    const res = await plan({ vehicleId: 1, locationIds: [4] });
    expect(t.ctx.stores.trips.get(res.body.id)!.tripDate).toBe('2026-11-30');
  });

  it('TC-HI-02 opens an old trip with markers and order without calling Google', async () => {
    const created = (await plan({ vehicleId: 1, locationIds: [4, 5, 6] })).body;
    fake.calls.length = 0;

    const res = await request(t.app).get(`/trips/${created.id}`);

    expect(res.status).toBe(200);
    expect(res.body.stops.map((s: { location: { id: number; latitude: number } }) => s.location.id)).toEqual([6, 5, 4]);
    expect(res.body.warehouse).toMatchObject({ id: 1, latitude: 13.668 });
    expect(res.body.encodedPolyline).toBeUndefined();
    expect(fake.calls).toHaveLength(0);
  });

  it('TC-HI-03 redraws the route on demand with one Compute Routes call and does not store it', async () => {
    const created = (await plan({ vehicleId: 1, locationIds: [4, 5] })).body;
    fake.calls.length = 0;

    const res = await request(t.app).post(`/trips/${created.id}/route`);

    expect(res.status).toBe(200);
    expect(res.body.encodedPolyline).toBe('u{~vFvyys@fS]');
    expect(fake.calls).toHaveLength(1);
    expect(routeCalls()).toHaveLength(1);
    expect(t.ctx.stores.trips.get(created.id)).not.toHaveProperty('encodedPolyline');
  });

  it('returns 404 for an unknown trip', async () => {
    expect((await request(t.app).get('/trips/999')).status).toBe(404);
    expect((await request(t.app).post('/trips/999/route')).status).toBe(404);
  });
});
