import { describe, it, expect, vi } from 'vitest';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CUSTOMERS, VEHICLES, WAREHOUSES, masterDataHandlers, mockApi, renderApp } from './harness';
import { dict } from '../i18n';

vi.mock('@vis.gl/react-google-maps', () => import('./mapsMock'));

describe('TC-UI-07 two languages', () => {
  it('every label has both a Thai and an English text', () => {
    for (const [key, v] of Object.entries(dict)) {
      expect(v.th.trim(), `${key}.th`).not.toBe('');
      expect(v.en.trim(), `${key}.en`).not.toBe('');
    }
  });

  it('switching language changes the navigation', async () => {
    mockApi(masterDataHandlers);
    const user = userEvent.setup();
    renderApp('/');
    expect(screen.getByRole('link', { name: 'วางเที่ยว' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'English' }));

    expect(screen.getByRole('link', { name: 'Plan trip' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Google API report' })).toBeInTheDocument();
    expect(await screen.findByLabelText('Vehicle')).toBeInTheDocument();
  });
});

describe('HistoryPage', () => {
  const summary = {
    id: 7,
    tripDate: '2026-11-29',
    createdAt: '2026-11-29T03:00:00.000Z',
    vehicle: { id: 1, vehicleCode: 'TRK-01', vehicleName: 'รถ 1', plateNumber: '70-1234' },
    warehouse: { id: 1, name: 'คลังบางนา' },
    stopCount: 2,
    totalDistanceMeters: 18000,
    totalDurationSeconds: 1800,
  };
  const detail = {
    id: 7,
    tripDate: '2026-11-29',
    createdAt: '2026-11-29T03:00:00.000Z',
    vehicle: VEHICLES[0],
    warehouse: WAREHOUSES[0],
    stops: [
      { sequenceNumber: 1, locationId: 5, legDistanceMeters: 4000, legDurationSeconds: 400, location: CUSTOMERS[1] },
      { sequenceNumber: 2, locationId: 4, legDistanceMeters: 5000, legDurationSeconds: 500, location: CUSTOMERS[0] },
    ],
    returnLegDistanceMeters: 9000,
    totalDistanceMeters: 18000,
    totalDurationSeconds: 1800,
  };

  it('lists trips and filters by vehicle', async () => {
    const calls = mockApi({ ...masterDataHandlers, 'GET /trips': () => ({ body: { total: 1, items: [summary] } }) });
    const user = userEvent.setup();
    renderApp('/history');

    expect(await screen.findByRole('link', { name: '#7' })).toBeInTheDocument();
    expect(screen.getByText('18.0 กม.')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('รถ'), await screen.findByRole('option', { name: 'TRK-02 · 70-5678' }));
    await waitFor(() => expect(calls.some((c) => c.path.startsWith('/trips?') && c.path.includes('vehicleId=2'))).toBe(true));
  });

  it('shows an empty state with a way forward', async () => {
    mockApi({ ...masterDataHandlers, 'GET /trips': () => ({ body: { total: 0, items: [] } }) });
    renderApp('/history');
    expect(await screen.findByText(/วางเที่ยวแรกได้ที่หน้า/)).toBeInTheDocument();
  });

  it('TC-HI-02/03 opens a trip without a route, and redraws it on demand', async () => {
    const calls = mockApi({
      ...masterDataHandlers,
      'GET /trips/7': () => ({ body: detail }),
      'POST /trips/7/route': () => ({ body: { tripId: 7, encodedPolyline: 'xyz', distanceMeters: 18000, durationSeconds: 1800, legs: [] } }),
    });
    const user = userEvent.setup();
    renderApp('/history/7');

    const table = await screen.findByTestId('leg-table');
    expect(within(table).getAllByRole('row')[2]).toHaveTextContent(CUSTOMERS[1]!.name);
    expect(screen.getAllByTestId('pin').map((p) => p.textContent)).toEqual(['W', '1', '2']);
    expect(calls.some((c) => c.path.endsWith('/route'))).toBe(false);

    await user.click(screen.getByRole('button', { name: 'วาดเส้นทางใหม่' }));

    await waitFor(() => expect(calls.filter((c) => c.method === 'POST' && c.path === '/trips/7/route')).toHaveLength(1));
    await waitFor(() => expect(screen.getByRole('button', { name: 'วาดเส้นทางใหม่' })).toBeDisabled());
  });
});

describe('ReportPage', () => {
  it('shows the monthly estimate and the request/response of a call', async () => {
    mockApi({
      'GET /reports/google-usage': () => ({
        body: {
          month: '2026-11',
          currency: 'USD',
          pricingCheckedAt: '2026-11-29',
          totalUsd: 10,
          failedCalls: 1,
          rows: [{ sku: 'Routes: Compute Route Matrix Essentials', calls: 3, units: 12000, freePerMonth: 10000, billableUnits: 2000, pricePer1000: 5, costUsd: 10 }],
        },
      }),
      'GET /google-calls/c1': () => ({
        body: {
          id: 'c1', calledAt: '2026-11-29T03:00:00.000Z', tripId: 7, api: 'ROUTE_MATRIX', sku: 'Routes: Compute Route Matrix Essentials',
          billableUnits: 16, method: 'POST', url: 'https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix',
          fieldMask: 'originIndex,destinationIndex', httpStatus: 200, latencyMs: 210, error: null,
          requestBody: { travelMode: 'DRIVE', routingPreference: 'TRAFFIC_UNAWARE' }, responseBody: [{ originIndex: 0, distanceMeters: 5182 }],
        },
      }),
      'GET /google-calls': () => ({
        body: {
          from: '2026-11-01', to: '2026-11-30',
          items: [{ id: 'c1', calledAt: '2026-11-29T03:00:00.000Z', tripId: 7, api: 'ROUTE_MATRIX', sku: 'x', billableUnits: 16, method: 'POST', url: 'u', fieldMask: null, httpStatus: 200, latencyMs: 210, error: null }],
        },
      }),
    });
    const user = userEvent.setup();
    renderApp('/report');

    expect(await screen.findByTestId('usage-total')).toHaveTextContent('$10.00');
    expect(within(screen.getByTestId('usage-table')).getByText('2,000')).toBeInTheDocument();

    await user.click(await screen.findByText('#7'));

    const detail = await screen.findByTestId('call-detail');
    expect(detail).toHaveTextContent('TRAFFIC_UNAWARE');
    expect(detail).toHaveTextContent('5182');
    expect(detail).toHaveTextContent('X-Goog-FieldMask: originIndex,destinationIndex');
  });
});

describe('DataPage', () => {
  it('adds a vehicle with its home warehouse and deactivates one', async () => {
    const calls = mockApi({
      ...masterDataHandlers,
      'POST /vehicles': (c) => ({ status: 201, body: { id: 3, isActive: true, createdAt: '', ...(c.body as object) } }),
      'PATCH /vehicles/': () => ({ body: { ...VEHICLES[0], isActive: false } }),
    });
    const user = userEvent.setup();
    renderApp('/data');

    await screen.findByTestId('vehicles-table');
    await user.type(screen.getByLabelText('รหัส'), 'TRK-03');
    await user.type(screen.getByLabelText('ชื่อ'), 'รถ 3');
    await user.type(screen.getByLabelText('ทะเบียน'), '71-0001');
    await user.selectOptions(screen.getByLabelText('คลังประจำ'), '3');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));

    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.path === '/vehicles')?.body).toEqual({
      vehicleCode: 'TRK-03', vehicleName: 'รถ 3', plateNumber: '71-0001', driverName: null, homeWarehouseLocationId: 3,
    }));

    await user.click(within(screen.getByTestId('vehicles-table')).getAllByRole('button', { name: 'ปิดใช้งาน' })[0]!);
    await waitFor(() => expect(calls.find((c) => c.method === 'PATCH')).toMatchObject({ path: '/vehicles/1', body: { isActive: false } }));
  });

  it('lists locations with their type', async () => {
    mockApi(masterDataHandlers);
    const user = userEvent.setup();
    renderApp('/data');
    await user.click(await screen.findByRole('tab', { name: 'สถานที่' }));
    const table = await screen.findByTestId('locations-table');
    expect(within(table).getAllByText('คลัง')).toHaveLength(3);
    expect(within(table).getAllByText('ลูกค้า')).toHaveLength(6);
  });
});
