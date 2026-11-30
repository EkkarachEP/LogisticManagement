import { z } from 'zod';
import type { AppContext } from '../context';
import type { Location, Trip } from '../domain/schemas';
import { nearestNeighbor } from '../routing/nearestNeighbor';
import { notFound, validation } from '../http/errors';

export const MAX_STOPS = 5; // R1

export const planRequestSchema = z.object({
  vehicleId: z.number().int().positive(),
  warehouseId: z.number().int().positive().optional(),
  locationIds: z.array(z.number().int().positive()).min(1, 'select at least 1 stop').max(MAX_STOPS, `at most ${MAX_STOPS} stops`),
});
export type PlanRequest = z.infer<typeof planRequestSchema>;

export interface PlannedTrip {
  id: number;
  tripDate: string;
  vehicleId: number;
  warehouse: Location;
  stops: { sequenceNumber: number; location: Location; legDistanceMeters: number; legDurationSeconds: number | null }[];
  returnLegDistanceMeters: number;
  returnLegDurationSeconds: number | null;
  totalDistanceMeters: number;
  totalDurationSeconds: number | null;
  encodedPolyline: string;
}

/**
 * requirement-v1 §7 with Q4 = (ก) no distance cache:
 * validate (R1–R3) → Route Matrix → nearest neighbor (R4, R5) → Compute Routes → save (R9).
 * Nothing reaches Google until the request is valid.
 */
export async function planTrip(ctx: AppContext, input: PlanRequest): Promise<PlannedTrip> {
  const { locations, vehicles, trips } = ctx.stores;

  const vehicle = vehicles.get(input.vehicleId);
  if (!vehicle || !vehicle.isActive) throw notFound('vehicle');

  const warehouseId = input.warehouseId ?? vehicle.homeWarehouseLocationId; // R3
  const warehouse = locations.get(warehouseId);
  if (!warehouse || warehouse.locationType !== 'WAREHOUSE' || !warehouse.isActive) {
    throw validation('warehouseId must be an active warehouse', { warehouseId });
  }

  if (new Set(input.locationIds).size !== input.locationIds.length) {
    throw validation('a stop cannot be selected twice', { locationIds: input.locationIds }); // R2
  }
  const stops = input.locationIds.map((id) => {
    const loc = locations.get(id);
    if (!loc || !loc.isActive) throw validation(`location ${id} does not exist or is inactive`, { locationId: id });
    if (loc.locationType !== 'CUSTOMER') throw validation(`location ${id} is a warehouse, not a delivery stop`, { locationId: id });
    return loc;
  });

  const tripId = trips.reserveId(); // so the Google log can point at this trip
  const points = [warehouse, ...stops];
  const matrix = await ctx.google.computeRouteMatrix(points, { tripId });
  const nn = nearestNeighbor(matrix.distances);

  const orderedStops = nn.order.map((i) => points[i]!);
  const route = await ctx.google.computeRoutes(warehouse, orderedStops, warehouse, { tripId });

  // Leg figures come from the matrix that decided the order (R5); durations are estimates (R7).
  const path = [0, ...nn.order, 0];
  const legDurations = path.slice(1).map((to, k) => matrix.durations[path[k]!]![to] ?? null);
  const totalDuration = legDurations.every((d) => d !== null) ? legDurations.reduce((s, d) => s! + d!, 0)! : null;

  const now = ctx.now();
  const trip: Omit<Trip, 'id'> = {
    vehicleId: vehicle.id,
    warehouseLocationId: warehouse.id,
    tripDate: bangkokDate(now),
    stops: orderedStops.map((loc, k) => ({
      sequenceNumber: k + 1,
      locationId: loc.id,
      legDistanceMeters: nn.legsMeters[k]!,
      legDurationSeconds: legDurations[k] ?? null,
    })),
    returnLegDistanceMeters: nn.legsMeters.at(-1)!,
    returnLegDurationSeconds: legDurations.at(-1) ?? null,
    totalDistanceMeters: nn.totalMeters,
    totalDurationSeconds: totalDuration,
    createdAt: now.toISOString(),
  };
  const saved = await trips.insert(trip, { id: tripId });

  return {
    id: saved.id,
    tripDate: saved.tripDate,
    vehicleId: saved.vehicleId,
    warehouse,
    stops: saved.stops.map((s, k) => ({ ...s, location: orderedStops[k]! })),
    returnLegDistanceMeters: saved.returnLegDistanceMeters,
    returnLegDurationSeconds: saved.returnLegDurationSeconds,
    totalDistanceMeters: saved.totalDistanceMeters,
    totalDurationSeconds: saved.totalDurationSeconds,
    encodedPolyline: route.encodedPolyline, // returned to the client, not stored (Q1/Q3)
  };
}

export function bangkokDate(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
