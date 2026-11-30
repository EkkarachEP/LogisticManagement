import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { buildTestApp } from './helpers';

let t: Awaited<ReturnType<typeof buildTestApp>>;
beforeEach(async () => {
  t = await buildTestApp();
});

const customer = {
  locationType: 'CUSTOMER',
  name: 'ร้านตัวอย่าง',
  address: '1 ถนนพหลโยธิน จตุจักร กรุงเทพฯ',
  latitude: 13.8166,
  longitude: 100.5612,
};

describe('GET /health', () => {
  it('responds ok', async () => {
    const res = await request(t.app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('locations', () => {
  it('TC-MD-01 starts with the 3 seeded warehouses', async () => {
    const res = await request(t.app).get('/locations?type=WAREHOUSE');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body.every((l: { locationType: string }) => l.locationType === 'WAREHOUSE')).toBe(true);
  });

  it('TC-MD-02 creates a customer location that then appears in the active list', async () => {
    const created = await request(t.app).post('/locations').send(customer);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ ...customer, placeId: null, isActive: true });
    expect(typeof created.body.id).toBe('number');

    const list = await request(t.app).get('/locations?active=true&type=CUSTOMER');
    expect(list.body.map((l: { id: number }) => l.id)).toContain(created.body.id);

    const stored = t.ctx.stores.locations.get(created.body.id);
    expect(stored?.name).toBe('ร้านตัวอย่าง');
  });

  it('keeps the Google place_id when given', async () => {
    const res = await request(t.app).post('/locations').send({ ...customer, placeId: 'ChIJxyz123' });
    expect(res.body.placeId).toBe('ChIJxyz123');
  });

  it('TC-MD-03 rejects coordinates out of range', async () => {
    const res = await request(t.app).post('/locations').send({ ...customer, latitude: 91 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('rejects a missing name', async () => {
    const res = await request(t.app).post('/locations').send({ ...customer, name: '' });
    expect(res.status).toBe(400);
  });

  it('TC-MD-05 a deactivated location disappears from the active list but can still be fetched', async () => {
    const { body: loc } = await request(t.app).post('/locations').send(customer);

    const patched = await request(t.app).patch(`/locations/${loc.id}`).send({ isActive: false });
    expect(patched.status).toBe(200);
    expect(patched.body.isActive).toBe(false);

    const active = await request(t.app).get('/locations?active=true');
    expect(active.body.map((l: { id: number }) => l.id)).not.toContain(loc.id);
    const one = await request(t.app).get(`/locations/${loc.id}`);
    expect(one.status).toBe(200);
  });

  it('updates coordinates and bumps updatedAt', async () => {
    const { body: loc } = await request(t.app).post('/locations').send(customer);
    await new Promise((r) => setTimeout(r, 5));

    const res = await request(t.app).patch(`/locations/${loc.id}`).send({ latitude: 13.9, longitude: 100.6 });

    expect(res.body).toMatchObject({ latitude: 13.9, longitude: 100.6 });
    expect(res.body.updatedAt > loc.updatedAt).toBe(true);
  });

  it('returns 404 for an unknown location', async () => {
    expect((await request(t.app).get('/locations/999')).status).toBe(404);
    expect((await request(t.app).patch('/locations/999').send({ name: 'x' })).status).toBe(404);
  });
});

describe('vehicles', () => {
  const vehicle = (homeWarehouseLocationId: number) => ({
    vehicleCode: 'TRK-99',
    vehicleName: 'รถ 6 ล้อ ทดสอบ',
    plateNumber: '1กข 1234',
    driverName: 'คนขับทดสอบ',
    homeWarehouseLocationId,
  });

  it('creates a vehicle with a home warehouse', async () => {
    const res = await request(t.app).post('/vehicles').send(vehicle(1));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ...vehicle(1), isActive: true });
  });

  it('TC-MD-04 rejects a home warehouse that is a customer location', async () => {
    const { body: cust } = await request(t.app).post('/locations').send(customer);
    const res = await request(t.app).post('/vehicles').send(vehicle(cust.id));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('rejects a home warehouse that does not exist', async () => {
    const res = await request(t.app).post('/vehicles').send(vehicle(999));
    expect(res.status).toBe(400);
  });

  it('lists seeded vehicles and hides inactive ones from the active list', async () => {
    const all = await request(t.app).get('/vehicles');
    expect(all.body.length).toBeGreaterThan(0);
    const first = all.body[0];

    await request(t.app).patch(`/vehicles/${first.id}`).send({ isActive: false });

    const active = await request(t.app).get('/vehicles?active=true');
    expect(active.body.map((v: { id: number }) => v.id)).not.toContain(first.id);
  });

  it('validates the home warehouse on update too', async () => {
    const { body: cust } = await request(t.app).post('/locations').send(customer);
    const res = await request(t.app).patch('/vehicles/1').send({ homeWarehouseLocationId: cust.id });
    expect(res.status).toBe(400);
  });
});
