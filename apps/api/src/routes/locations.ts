import { Router } from 'express';
import { z } from 'zod';
import type { AppContext } from '../context';
import { locationTypeSchema } from '../domain/schemas';
import { notFound } from '../http/errors';
import { idParam, boolQuery } from './params';

const createSchema = z.object({
  locationType: locationTypeSchema,
  name: z.string().trim().min(1),
  address: z.string().trim().min(1),
  placeId: z.string().min(1).nullable().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
const patchSchema = createSchema.partial().extend({ isActive: z.boolean().optional() });
const listQuery = z.object({ type: locationTypeSchema.optional(), active: boolQuery });

export function locationsRouter(ctx: AppContext) {
  const r = Router();
  const store = ctx.stores.locations;

  r.get('/', (req, res) => {
    const q = listQuery.parse(req.query);
    const rows = store
      .all()
      .filter((l) => (q.type ? l.locationType === q.type : true))
      .filter((l) => (q.active === undefined ? true : l.isActive === q.active));
    res.json(rows);
  });

  r.get('/:id', (req, res) => {
    const loc = store.get(idParam(req.params.id));
    if (!loc) throw notFound('location');
    res.json(loc);
  });

  r.post('/', async (req, res) => {
    const body = createSchema.parse(req.body);
    const ts = ctx.now().toISOString();
    const created = await store.insert({ ...body, placeId: body.placeId ?? null, isActive: true, createdAt: ts, updatedAt: ts });
    res.status(201).json(created);
  });

  r.patch('/:id', async (req, res) => {
    const id = idParam(req.params.id);
    if (!store.get(id)) throw notFound('location');
    const patch = patchSchema.parse(req.body);
    res.json(await store.update(id, { ...patch, updatedAt: ctx.now().toISOString() }));
  });

  return r;
}
