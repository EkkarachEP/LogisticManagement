import { Router } from 'express';
import { z } from 'zod';
import type { AppContext } from '../context';
import type { Trip } from '../domain/schemas';
import { planRequestSchema, planTrip } from '../trips/planTrip';
import { notFound } from '../http/errors';
import { idParam } from './params';

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD');
const listQuery = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  vehicleId: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export function tripsRouter(ctx: AppContext) {
  const r = Router();
  const { trips, locations, vehicles } = ctx.stores;

  const detail = (trip: Trip) => ({
    ...trip,
    vehicle: vehicles.get(trip.vehicleId) ?? null,
    warehouse: locations.get(trip.warehouseLocationId) ?? null,
    stops: trip.stops.map((s) => ({ ...s, location: locations.get(s.locationId) ?? null })),
  });

  r.post('/plan', async (req, res) => {
    res.status(201).json(await planTrip(ctx, planRequestSchema.parse(req.body)));
  });

  r.get('/', (req, res) => {
    const q = listQuery.parse(req.query);
    const rows = trips
      .all()
      .filter((t) => (q.from ? t.tripDate >= q.from : true))
      .filter((t) => (q.to ? t.tripDate <= q.to : true))
      .filter((t) => (q.vehicleId ? t.vehicleId === q.vehicleId : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
    const items = rows.slice(q.offset, q.offset + q.limit).map((t) => {
      const v = vehicles.get(t.vehicleId);
      const w = locations.get(t.warehouseLocationId);
      return {
        id: t.id,
        tripDate: t.tripDate,
        createdAt: t.createdAt,
        vehicle: v ? { id: v.id, vehicleCode: v.vehicleCode, vehicleName: v.vehicleName, plateNumber: v.plateNumber } : null,
        warehouse: w ? { id: w.id, name: w.name } : null,
        stopCount: t.stops.length,
        totalDistanceMeters: t.totalDistanceMeters,
        totalDurationSeconds: t.totalDurationSeconds,
      };
    });
    res.json({ total: rows.length, items });
  });

  r.get('/:id', (req, res) => {
    const trip = trips.get(idParam(req.params.id));
    if (!trip) throw notFound('trip');
    res.json(detail(trip));
  });

  /** Redraw an old trip (TC-HI-03): one Compute Routes call, nothing stored. */
  r.post('/:id/route', async (req, res) => {
    const trip = trips.get(idParam(req.params.id));
    if (!trip) throw notFound('trip');
    const warehouse = locations.get(trip.warehouseLocationId);
    const stops = trip.stops.map((s) => locations.get(s.locationId));
    if (!warehouse || stops.some((s) => !s)) throw notFound('trip location');
    const route = await ctx.google.computeRoutes(warehouse, stops as NonNullable<(typeof stops)[number]>[], warehouse, { tripId: trip.id });
    res.json({ tripId: trip.id, ...route });
  });

  return r;
}
