import type {
  GoogleApi,
  GoogleCall,
  GoogleCallSummary,
  Location,
  LocationType,
  PlaceLocation,
  PlaceSuggestion,
  PlannedTrip,
  RouteDrawing,
  TripDetail,
  TripSummary,
  UsageReport,
  Vehicle,
} from './types';

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: init?.method ?? 'GET',
      headers: init?.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'cannot reach the API server');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error?.code ?? 'HTTP', data?.error?.message ?? `HTTP ${res.status}`);
  return data as T;
}

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') s.set(k, String(v));
  const out = s.toString();
  return out ? `?${out}` : '';
};

export type NewLocation = Pick<Location, 'locationType' | 'name' | 'address' | 'latitude' | 'longitude'> & { placeId?: string | null };
export type NewVehicle = Pick<Vehicle, 'vehicleCode' | 'vehicleName' | 'plateNumber' | 'homeWarehouseLocationId'> & { driverName?: string | null };

export const api = {
  locations: (q: { type?: LocationType; active?: boolean } = {}) => call<Location[]>(`/locations${qs(q)}`),
  createLocation: (body: NewLocation) => call<Location>('/locations', { method: 'POST', body }),
  updateLocation: (id: number, body: Partial<NewLocation> & { isActive?: boolean }) =>
    call<Location>(`/locations/${id}`, { method: 'PATCH', body }),

  vehicles: (q: { active?: boolean } = {}) => call<Vehicle[]>(`/vehicles${qs(q)}`),
  createVehicle: (body: NewVehicle) => call<Vehicle>('/vehicles', { method: 'POST', body }),
  updateVehicle: (id: number, body: Partial<NewVehicle> & { isActive?: boolean }) =>
    call<Vehicle>(`/vehicles/${id}`, { method: 'PATCH', body }),

  autocomplete: (input: string, sessionToken: string) =>
    call<PlaceSuggestion[]>('/places/autocomplete', { method: 'POST', body: { input, sessionToken } }),
  placeDetails: (placeId: string, sessionToken: string) =>
    call<PlaceLocation>(`/places/${encodeURIComponent(placeId)}${qs({ sessionToken })}`),
  reverseGeocode: (lat: number, lng: number) => call<{ result: PlaceLocation | null }>(`/geocode/reverse${qs({ lat, lng })}`),

  planTrip: (body: { vehicleId: number; warehouseId?: number; locationIds: number[] }) =>
    call<PlannedTrip>('/trips/plan', { method: 'POST', body }),
  trips: (q: { from?: string; to?: string; vehicleId?: number }) => call<{ total: number; items: TripSummary[] }>(`/trips${qs(q)}`),
  trip: (id: number) => call<TripDetail>(`/trips/${id}`),
  redrawTrip: (id: number) => call<RouteDrawing>(`/trips/${id}/route`, { method: 'POST' }),

  usage: (month: string) => call<UsageReport>(`/reports/google-usage${qs({ month })}`),
  googleCalls: (q: { from?: string; to?: string; tripId?: number; api?: GoogleApi }) =>
    call<{ from: string; to: string; items: GoogleCallSummary[] }>(`/google-calls${qs(q)}`),
  googleCall: (id: string) => call<GoogleCall>(`/google-calls/${encodeURIComponent(id)}`),
};
