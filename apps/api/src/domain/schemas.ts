import { z } from 'zod';

// Record shapes mirror the tables in requirement-v1 §6 (camelCase) so they can move to PostgreSQL later.

export const locationTypeSchema = z.enum(['WAREHOUSE', 'CUSTOMER']);

export const locationSchema = z.object({
  id: z.number().int().positive(),
  locationType: locationTypeSchema,
  name: z.string().min(1),
  address: z.string().min(1),
  placeId: z.string().nullable(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Location = z.infer<typeof locationSchema>;

export const vehicleSchema = z.object({
  id: z.number().int().positive(),
  vehicleCode: z.string().min(1),
  vehicleName: z.string().min(1),
  plateNumber: z.string().min(1),
  driverName: z.string().nullable(),
  homeWarehouseLocationId: z.number().int().positive(),
  isActive: z.boolean(),
  createdAt: z.string(),
});
export type Vehicle = z.infer<typeof vehicleSchema>;

export const tripStopSchema = z.object({
  sequenceNumber: z.number().int().min(1).max(5),
  locationId: z.number().int().positive(),
  legDistanceMeters: z.number().int().nonnegative(), // from the previous point
  legDurationSeconds: z.number().int().nonnegative().nullable(),
});
export type TripStop = z.infer<typeof tripStopSchema>;

export const tripSchema = z.object({
  id: z.number().int().positive(),
  vehicleId: z.number().int().positive(),
  warehouseLocationId: z.number().int().positive(),
  tripDate: z.string(), // YYYY-MM-DD
  stops: z.array(tripStopSchema).min(1).max(5),
  returnLegDistanceMeters: z.number().int().nonnegative(),
  returnLegDurationSeconds: z.number().int().nonnegative().nullable(),
  totalDistanceMeters: z.number().int().nonnegative(),
  totalDurationSeconds: z.number().int().nonnegative().nullable(),
  createdAt: z.string(),
});
export type Trip = z.infer<typeof tripSchema>;

export const googleApiSchema = z.enum([
  'ROUTE_MATRIX',
  'COMPUTE_ROUTES',
  'PLACES_AUTOCOMPLETE',
  'PLACE_DETAILS',
  'GEOCODING',
]);
export type GoogleApi = z.infer<typeof googleApiSchema>;

export interface GoogleApiCall {
  id: string;
  calledAt: string;
  tripId: number | null;
  api: GoogleApi;
  sku: string;
  billableUnits: number;
  method: 'GET' | 'POST';
  url: string; // key removed
  fieldMask: string | null;
  requestBody: unknown;
  responseBody: unknown;
  httpStatus: number | null;
  latencyMs: number;
  error: string | null;
  [key: string]: unknown;
}
