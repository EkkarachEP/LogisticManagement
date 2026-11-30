// Mirrors the API responses of apps/api.

export type LocationType = 'WAREHOUSE' | 'CUSTOMER';

export interface Location {
  id: number;
  locationType: LocationType;
  name: string;
  address: string;
  placeId: string | null;
  latitude: number;
  longitude: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Vehicle {
  id: number;
  vehicleCode: string;
  vehicleName: string;
  plateNumber: string;
  driverName: string | null;
  homeWarehouseLocationId: number;
  isActive: boolean;
  createdAt: string;
}

export interface PlannedStop {
  sequenceNumber: number;
  location: Location;
  legDistanceMeters: number;
  legDurationSeconds: number | null;
}

export interface PlannedTrip {
  id: number;
  tripDate: string;
  vehicleId: number;
  warehouse: Location;
  stops: PlannedStop[];
  returnLegDistanceMeters: number;
  returnLegDurationSeconds: number | null;
  totalDistanceMeters: number;
  totalDurationSeconds: number | null;
  encodedPolyline: string;
}

export interface TripSummary {
  id: number;
  tripDate: string;
  createdAt: string;
  vehicle: Pick<Vehicle, 'id' | 'vehicleCode' | 'vehicleName' | 'plateNumber'> | null;
  warehouse: Pick<Location, 'id' | 'name'> | null;
  stopCount: number;
  totalDistanceMeters: number;
  totalDurationSeconds: number | null;
}

export interface TripDetail {
  id: number;
  tripDate: string;
  createdAt: string;
  vehicle: Vehicle | null;
  warehouse: Location | null;
  stops: { sequenceNumber: number; locationId: number; legDistanceMeters: number; legDurationSeconds: number | null; location: Location | null }[];
  returnLegDistanceMeters: number;
  totalDistanceMeters: number;
  totalDurationSeconds: number | null;
}

export interface RouteDrawing {
  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
}

export interface PlaceSuggestion {
  placeId: string;
  mainText: string;
  secondaryText: string;
}

export interface PlaceLocation {
  placeId: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
}

export interface UsageRow {
  sku: string;
  calls: number;
  units: number;
  freePerMonth: number;
  billableUnits: number;
  pricePer1000: number | null;
  costUsd: number;
}

export interface UsageReport {
  month: string;
  currency: string;
  pricingCheckedAt: string;
  rows: UsageRow[];
  totalUsd: number;
  failedCalls: number;
}

export type GoogleApi = 'ROUTE_MATRIX' | 'COMPUTE_ROUTES' | 'PLACES_AUTOCOMPLETE' | 'PLACE_DETAILS' | 'GEOCODING';

export interface GoogleCallSummary {
  id: string;
  calledAt: string;
  tripId: number | null;
  api: GoogleApi;
  sku: string;
  billableUnits: number;
  method: string;
  url: string;
  fieldMask: string | null;
  httpStatus: number | null;
  latencyMs: number;
  error: string | null;
}

export interface GoogleCall extends GoogleCallSummary {
  requestBody: unknown;
  responseBody: unknown;
  responseBodyPurged?: boolean;
}
