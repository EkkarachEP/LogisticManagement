import { randomUUID } from 'node:crypto';
import type { JsonlLog } from '../storage/jsonlLog';
import type { GoogleApi, GoogleApiCall } from '../domain/schemas';
import { GoogleApiError } from '../http/errors';

/**
 * The only place that talks to Google. Field masks and routing options are fixed here so every
 * call stays on the Essentials SKUs (see the "Google API ต่อ 1 เที่ยว" explainer):
 *  - routingPreference TRAFFIC_UNAWARE (TRAFFIC_AWARE → Pro)
 *  - no optimizeWaypointOrder (→ Pro)
 *  - Place Details without displayName (→ Pro) and never "*"
 * Every attempt is appended to the google-api-calls log; the API key is never logged.
 */

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface CallContext {
  tripId?: number | null;
}

export interface RouteMatrix {
  /** distances[i][j] meters from point i to point j; null = no route. */
  distances: (number | null)[][];
  durations: (number | null)[][];
}

export interface ComputedRoute {
  distanceMeters: number;
  durationSeconds: number;
  encodedPolyline: string;
  legs: { distanceMeters: number; durationSeconds: number }[];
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

export const SKU = {
  ROUTE_MATRIX: 'Routes: Compute Route Matrix Essentials',
  COMPUTE_ROUTES: 'Routes: Compute Routes Essentials',
  PLACES_AUTOCOMPLETE: 'Places: Autocomplete Requests',
  PLACE_DETAILS: 'Places: Place Details Essentials',
  GEOCODING: 'Geocoding',
} as const satisfies Record<GoogleApi, string>;

const FIELD_MASK = {
  ROUTE_MATRIX: 'originIndex,destinationIndex,distanceMeters,duration,condition,status',
  COMPUTE_ROUTES:
    'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.legs.distanceMeters,routes.legs.duration',
  PLACE_DETAILS: 'id,formattedAddress,location',
} as const;

const ROUTES_BASE = 'https://routes.googleapis.com';
const PLACES_BASE = 'https://places.googleapis.com/v1';
const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

export interface GatewayOptions {
  apiKey: string | undefined;
  log: JsonlLog<GoogleApiCall>;
  now: () => Date;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retryDelayMs?: number;
}

interface Request {
  api: GoogleApi;
  billableUnits: number;
  method: 'GET' | 'POST';
  url: string;
  fieldMask: string | null;
  body?: unknown;
  keyInQuery?: boolean;
  tripId: number | null;
}

export class GoogleGateway {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly opts: GatewayOptions) {
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  async computeRouteMatrix(points: LatLng[], ctx: CallContext = {}): Promise<RouteMatrix> {
    const waypoints = points.map((p) => ({ waypoint: { location: { latLng: latLng(p) } } }));
    const rows = await this.send<MatrixElement[]>({
      api: 'ROUTE_MATRIX',
      billableUnits: points.length * points.length,
      method: 'POST',
      url: `${ROUTES_BASE}/distanceMatrix/v2:computeRouteMatrix`,
      fieldMask: FIELD_MASK.ROUTE_MATRIX,
      body: { origins: waypoints, destinations: waypoints, travelMode: 'DRIVE', routingPreference: 'TRAFFIC_UNAWARE' },
      tripId: ctx.tripId ?? null,
    });

    const n = points.length;
    const distances = square<number | null>(n, null);
    const durations = square<number | null>(n, null);
    for (const el of rows) {
      const o = el.originIndex ?? 0;
      const d = el.destinationIndex ?? 0;
      if (o === d) {
        distances[o]![d] = 0;
        durations[o]![d] = 0;
      } else if (el.condition === 'ROUTE_EXISTS') {
        distances[o]![d] = el.distanceMeters ?? 0;
        durations[o]![d] = seconds(el.duration);
      }
    }
    return { distances, durations };
  }

  async computeRoutes(origin: LatLng, stops: LatLng[], destination: LatLng, ctx: CallContext = {}): Promise<ComputedRoute> {
    const res = await this.send<{ routes?: RouteJson[] }>({
      api: 'COMPUTE_ROUTES',
      billableUnits: 1,
      method: 'POST',
      url: `${ROUTES_BASE}/directions/v2:computeRoutes`,
      fieldMask: FIELD_MASK.COMPUTE_ROUTES,
      body: {
        origin: { location: { latLng: latLng(origin) } },
        destination: { location: { latLng: latLng(destination) } },
        intermediates: stops.map((s) => ({ location: { latLng: latLng(s) } })),
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_UNAWARE',
      },
      tripId: ctx.tripId ?? null,
    });
    const route = res.routes?.[0];
    if (!route) throw new GoogleApiError('COMPUTE_ROUTES', 200, 'Google returned no route');
    return {
      distanceMeters: route.distanceMeters ?? 0,
      durationSeconds: seconds(route.duration) ?? 0,
      encodedPolyline: route.polyline?.encodedPolyline ?? '',
      legs: (route.legs ?? []).map((l) => ({ distanceMeters: l.distanceMeters ?? 0, durationSeconds: seconds(l.duration) ?? 0 })),
    };
  }

  async autocomplete(input: string, sessionToken: string): Promise<PlaceSuggestion[]> {
    const res = await this.send<{ suggestions?: AutocompleteSuggestion[] }>({
      api: 'PLACES_AUTOCOMPLETE',
      billableUnits: 1,
      method: 'POST',
      url: `${PLACES_BASE}/places:autocomplete`,
      fieldMask: null,
      body: { input, sessionToken, languageCode: 'th', includedRegionCodes: ['th'] },
      tripId: null,
    });
    return (res.suggestions ?? [])
      .map((s) => s.placePrediction)
      .filter((p): p is NonNullable<typeof p> => !!p?.placeId)
      .map((p) => ({
        placeId: p.placeId!,
        mainText: p.structuredFormat?.mainText?.text ?? p.text?.text ?? '',
        secondaryText: p.structuredFormat?.secondaryText?.text ?? '',
      }));
  }

  async placeDetails(placeId: string, sessionToken: string): Promise<PlaceLocation> {
    const qs = new URLSearchParams({ sessionToken, languageCode: 'th' });
    const res = await this.send<{ id?: string; formattedAddress?: string; location?: LatLng }>({
      api: 'PLACE_DETAILS',
      billableUnits: 1,
      method: 'GET',
      url: `${PLACES_BASE}/places/${encodeURIComponent(placeId)}?${qs}`,
      fieldMask: FIELD_MASK.PLACE_DETAILS,
      tripId: null,
    });
    if (!res.location) throw new GoogleApiError('PLACE_DETAILS', 200, 'place has no location');
    return {
      placeId: res.id ?? placeId,
      formattedAddress: res.formattedAddress ?? '',
      latitude: res.location.latitude,
      longitude: res.location.longitude,
    };
  }

  async reverseGeocode(lat: number, lng: number): Promise<PlaceLocation | null> {
    const qs = new URLSearchParams({ latlng: `${lat},${lng}`, language: 'th' });
    const res = await this.send<GeocodeJson>({
      api: 'GEOCODING',
      billableUnits: 1,
      method: 'GET',
      url: `${GEOCODE_URL}?${qs}`,
      fieldMask: null,
      keyInQuery: true,
      tripId: null,
    });
    const first = res.results?.[0];
    if (!first?.geometry?.location) return null;
    return {
      formattedAddress: first.formatted_address ?? '',
      placeId: first.place_id ?? '',
      latitude: first.geometry.location.lat,
      longitude: first.geometry.location.lng,
    };
  }

  // ---------------------------------------------------------------------------

  private async send<T>(req: Request): Promise<T> {
    const key = this.opts.apiKey;
    if (!key) throw new GoogleApiError(req.api, null, 'GOOGLE_SERVER_KEY is not configured');

    const maxAttempts = 2; // one retry, only for 5xx / network / timeout
    for (let attempt = 1; ; attempt++) {
      const outcome = await this.attempt<T>(req, key);
      if (outcome.ok) return outcome.data;
      if (!outcome.retryable || attempt >= maxAttempts) throw outcome.error;
      if (this.opts.retryDelayMs !== 0) await new Promise((r) => setTimeout(r, this.opts.retryDelayMs ?? 300));
    }
  }

  private async attempt<T>(
    req: Request,
    key: string,
  ): Promise<{ ok: true; data: T } | { ok: false; retryable: boolean; error: GoogleApiError }> {
    const started = performance.now();
    const calledAt = this.opts.now().toISOString();
    const url = req.keyInQuery ? `${req.url}&key=${encodeURIComponent(key)}` : req.url;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (!req.keyInQuery) headers['X-Goog-Api-Key'] = key;
    if (req.fieldMask) headers['X-Goog-FieldMask'] = req.fieldMask;

    let httpStatus: number | null = null;
    let responseBody: unknown = null;
    let error: GoogleApiError | null = null;
    let retryable = false;

    try {
      const res = await this.fetchImpl(url, {
        method: req.method,
        headers,
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
        signal: AbortSignal.timeout(this.opts.timeoutMs ?? 10_000),
      });
      httpStatus = res.status;
      const text = await res.text();
      responseBody = text ? safeJson(text) : null;
      if (!res.ok) {
        retryable = res.status >= 500;
        error = new GoogleApiError(req.api, res.status, `Google ${req.api} responded ${res.status}`);
      }
    } catch (err) {
      retryable = true;
      error = new GoogleApiError(req.api, null, `Google ${req.api} request failed: ${(err as Error).message}`);
    }

    await this.opts.log.append({
      id: randomUUID(),
      calledAt,
      tripId: req.tripId,
      api: req.api,
      sku: SKU[req.api],
      billableUnits: req.billableUnits,
      method: req.method,
      url: req.url, // never the key
      fieldMask: req.fieldMask,
      requestBody: req.body ?? null,
      responseBody,
      httpStatus,
      latencyMs: Math.round(performance.now() - started),
      error: error?.message ?? null,
    });

    return error ? { ok: false, retryable, error } : { ok: true, data: responseBody as T };
  }
}

// --- Google response shapes (only the fields we ask for) ----------------------

interface MatrixElement {
  originIndex?: number;
  destinationIndex?: number;
  distanceMeters?: number;
  duration?: string;
  condition?: string;
}
interface RouteJson {
  distanceMeters?: number;
  duration?: string;
  polyline?: { encodedPolyline?: string };
  legs?: { distanceMeters?: number; duration?: string }[];
}
interface AutocompleteSuggestion {
  placePrediction?: {
    placeId?: string;
    text?: { text?: string };
    structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } };
  };
}
interface GeocodeJson {
  status?: string;
  results?: { formatted_address?: string; place_id?: string; geometry?: { location?: { lat: number; lng: number } } }[];
}

const latLng = (p: LatLng) => ({ latitude: p.latitude, longitude: p.longitude });
const square = <V>(n: number, fill: V): V[][] => Array.from({ length: n }, () => Array<V>(n).fill(fill));
const seconds = (d: string | undefined): number | null => (d ? Math.round(parseFloat(d)) : null);
const safeJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};
