import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';
import { I18nProvider, type Lang } from '../i18n';
import { App } from '../App';
import type { Location, Vehicle } from '../types';

export interface ApiCall {
  method: string;
  path: string;
  body: unknown;
}
type Handler = (call: ApiCall) => { status?: number; body: unknown };

/** Fake backend: routes "METHOD /path" (query string ignored, prefix match on the longest key). */
export function mockApi(handlers: Record<string, Handler>) {
  const calls: ApiCall[] = [];
  const keys = Object.keys(handlers).sort((a, b) => b.length - a.length);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const call: ApiCall = { method: init?.method ?? 'GET', path: url.pathname + url.search, body: init?.body ? JSON.parse(String(init.body)) : undefined };
      calls.push(call);
      const key = keys.find((k) => {
        const [m, p] = k.split(' ');
        return m === call.method && url.pathname.startsWith(p!);
      });
      const out = key ? handlers[key]!(call) : { status: 404, body: { error: { code: 'NOT_FOUND', message: `no mock for ${call.method} ${url.pathname}` } } };
      return new Response(JSON.stringify(out.body), { status: out.status ?? 200, headers: { 'Content-Type': 'application/json' } });
    }),
  );
  return calls;
}

export function renderApp(path = '/', lang: Lang = 'th') {
  try {
    localStorage.clear();
  } catch {
    /* ignore */
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <I18nProvider initial={lang}>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nProvider>,
  );
}

const ts = '2026-11-29T00:00:00.000Z';
export const loc = (id: number, locationType: Location['locationType'], name: string, lat = 13.7 + id / 100, lng = 100.5 + id / 100): Location => ({
  id,
  locationType,
  name,
  address: `ที่อยู่ ${name}`,
  placeId: null,
  latitude: lat,
  longitude: lng,
  isActive: true,
  createdAt: ts,
  updatedAt: ts,
});

export const WAREHOUSES = [loc(1, 'WAREHOUSE', 'คลังบางนา'), loc(2, 'WAREHOUSE', 'คลังลาดกระบัง'), loc(3, 'WAREHOUSE', 'คลังรังสิต')];
export const CUSTOMERS = [4, 5, 6, 7, 8, 9].map((id) => loc(id, 'CUSTOMER', `ลูกค้า ${id}`));
export const VEHICLES: Vehicle[] = [
  { id: 1, vehicleCode: 'TRK-01', vehicleName: 'รถ 1', plateNumber: '70-1234', driverName: null, homeWarehouseLocationId: 1, isActive: true, createdAt: ts },
  { id: 2, vehicleCode: 'TRK-02', vehicleName: 'รถ 2', plateNumber: '70-5678', driverName: null, homeWarehouseLocationId: 2, isActive: true, createdAt: ts },
];

export const masterDataHandlers: Record<string, Handler> = {
  'GET /vehicles': () => ({ body: VEHICLES }),
  'GET /locations': (c) => ({
    body: c.path.includes('WAREHOUSE') ? WAREHOUSES : c.path.includes('CUSTOMER') ? CUSTOMERS : [...WAREHOUSES, ...CUSTOMERS],
  }),
};
