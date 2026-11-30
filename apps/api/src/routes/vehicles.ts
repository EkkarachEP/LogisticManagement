import { Router } from 'express';
import { z } from 'zod';
import type { AppContext } from '../context';
import { notFound, validation } from '../http/errors';
import { idParam, boolQuery } from './params';

const createSchema = z.object({
  vehicleCode: z.string().trim().min(1),
  vehicleName: z.string().trim().min(1),
  plateNumber: z.string().trim().min(1),
  driverName: z.string().trim().min(1).nullable().optional(),
  homeWarehouseLocationId: z.number().int().positive(),
});
const patchSchema = createSchema.partial().extend({ isActive: z.boolean().optional() });

export function vehiclesRouter(ctx: AppContext) {
  const r = Router();
  const store = ctx.stores.vehicles;

  const assertWarehouse = (locationId: number) => {
    const loc = ctx.stores.locations.get(locationId);
    if (!loc || loc.locationType !== 'WAREHOUSE' || !loc.isActive) {
      throw validation('homeWarehouseLocationId must be an active warehouse', { homeWarehouseLocationId: locationId });
    }
  };

  r.get('/', (req, res) => {
    const { active } = z.object({ active: boolQuery }).parse(req.query);
    res.json(store.all().filter((v) => (active === undefined ? true : v.isActive === active)));
  });

  r.get('/:id', (req, res) => {
    const v = store.get(idParam(req.params.id));
    if (!v) throw notFound('vehicle');
    res.json(v);
  });

  r.post('/', async (req, res) => {
    const body = createSchema.parse(req.body);
    assertWarehouse(body.homeWarehouseLocationId);
    const created = await store.insert({
      ...body,
      driverName: body.driverName ?? null,
      isActive: true,
      createdAt: ctx.now().toISOString(),
    });
    res.status(201).json(created);
  });

  r.patch('/:id', async (req, res) => {
    const id = idParam(req.params.id);
    if (!store.get(id)) throw notFound('vehicle');
    const patch = patchSchema.parse(req.body);
    if (patch.homeWarehouseLocationId !== undefined) assertWarehouse(patch.homeWarehouseLocationId);
    res.json(await store.update(id, patch));
  });

  return r;
}
