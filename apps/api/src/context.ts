import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { JsonCollection } from './storage/jsonCollection';
import { JsonlLog } from './storage/jsonlLog';
import { locationSchema, vehicleSchema, tripSchema, type Location, type Vehicle, type Trip, type GoogleApiCall } from './domain/schemas';
import { GoogleGateway } from './google/googleGateway';
import { pricingSchema, type Pricing } from './reports/pricing';

export interface AppContext {
  stores: {
    locations: JsonCollection<Location>;
    vehicles: JsonCollection<Vehicle>;
    trips: JsonCollection<Trip>;
  };
  googleLog: JsonlLog<GoogleApiCall>;
  google: GoogleGateway;
  pricing: Pricing;
  now: () => Date;
}

export interface ContextOptions {
  dataDir: string;
  seedDir: string;
  pricingFile: string;
  googleServerKey: string | undefined;
  fetchImpl?: typeof fetch;
  retryDelayMs?: number;
  now?: () => Date;
}

export async function createContext(opts: ContextOptions): Promise<AppContext> {
  const now = opts.now ?? (() => new Date());
  const file = (name: string) => path.join(opts.dataDir, name);
  const seed = (name: string) => path.join(opts.seedDir, name);

  const [locations, vehicles, trips] = await Promise.all([
    JsonCollection.open<Location>(file('locations.json'), locationSchema, seed('locations.json')),
    JsonCollection.open<Vehicle>(file('vehicles.json'), vehicleSchema, seed('vehicles.json')),
    JsonCollection.open<Trip>(file('trips.json'), tripSchema),
  ]);
  const googleLog = new JsonlLog<GoogleApiCall>(file('google-api-calls'));
  const pricing = pricingSchema.parse(JSON.parse(await readFile(opts.pricingFile, 'utf8')));
  const google = new GoogleGateway({ apiKey: opts.googleServerKey, log: googleLog, now, fetchImpl: opts.fetchImpl, retryDelayMs: opts.retryDelayMs });

  return { stores: { locations, vehicles, trips }, googleLog, google, pricing, now };
}
