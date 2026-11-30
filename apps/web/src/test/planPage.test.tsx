import { describe, it, expect, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CUSTOMERS, WAREHOUSES, loc, masterDataHandlers, mockApi, renderApp } from './harness';
import type { PlannedTrip } from '../types';

vi.mock('@vis.gl/react-google-maps', () => import('./mapsMock'));

const planned = (stopIds: number[]): PlannedTrip => ({
  id: 12,
  tripDate: '2026-11-29',
  vehicleId: 1,
  warehouse: WAREHOUSES[0]!,
  stops: stopIds.map((id, k) => ({ sequenceNumber: k + 1, location: CUSTOMERS.find((c) => c.id === id)!, legDistanceMeters: 2000 * (k + 1), legDurationSeconds: 300 })),
  returnLegDistanceMeters: 9000,
  returnLegDurationSeconds: 900,
  totalDistanceMeters: 2000 * ((stopIds.length * (stopIds.length + 1)) / 2) + 9000,
  totalDurationSeconds: 300 * stopIds.length + 900,
  encodedPolyline: 'abc',
});

async function ready() {
  await screen.findByLabelText('รถ');
}

async function addSaved(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.selectOptions(screen.getByLabelText('เลือกจากสถานที่ที่บันทึกไว้'), screen.getByRole('option', { name }));
  await user.click(screen.getByRole('button', { name: 'เพิ่ม' }));
}

describe('PlanPage', () => {
  it('TC-UI-01 picking a vehicle switches the warehouse to its home warehouse', async () => {
    mockApi(masterDataHandlers);
    const user = userEvent.setup();
    renderApp('/');
    await ready();

    await user.selectOptions(screen.getByLabelText('รถ'), '2');

    expect(screen.getByLabelText('คลัง')).toHaveValue('2');
    await user.selectOptions(screen.getByLabelText('คลัง'), '3');
    expect(screen.getByLabelText('คลัง')).toHaveValue('3');
  });

  it('TC-UI-02 at 5 stops the counter shows 5 / 5 and every way to add is disabled', async () => {
    mockApi(masterDataHandlers);
    const user = userEvent.setup();
    renderApp('/');
    await ready();

    for (const c of CUSTOMERS.slice(0, 5)) await addSaved(user, c.name);

    expect(screen.getByTestId('stop-counter')).toHaveTextContent('เลือกแล้ว 5 / 5 จุด');
    expect(screen.getByLabelText('เลือกจากสถานที่ที่บันทึกไว้')).toBeDisabled();
    expect(screen.getByLabelText('ค้นหาจาก Google Maps')).toBeDisabled();
    expect(screen.getByText('ครบ 5 จุดแล้ว')).toBeInTheDocument();

    const callsBefore = (fetch as unknown as { mock: { calls: unknown[] } }).mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'mock-map-click' }));
    expect((fetch as unknown as { mock: { calls: unknown[] } }).mock.calls.length).toBe(callsBefore); // no reverse geocode
  });

  it('TC-UI-03 a selected stop disappears from the dropdown and comes back when removed', async () => {
    mockApi(masterDataHandlers);
    const user = userEvent.setup();
    renderApp('/');
    await ready();

    await addSaved(user, 'ลูกค้า 4');
    const select = screen.getByLabelText('เลือกจากสถานที่ที่บันทึกไว้');
    expect(within(select).queryByRole('option', { name: 'ลูกค้า 4' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'ลบ ลูกค้า 4' }));
    expect(within(select).getByRole('option', { name: 'ลูกค้า 4' })).toBeInTheDocument();
  });

  it('TC-UI-04 typing fast sends at most 3 autocomplete requests, all in one session', async () => {
    const calls = mockApi({
      ...masterDataHandlers,
      'POST /places/autocomplete': () => ({ body: [{ placeId: 'P1', mainText: 'ร้านใหม่', secondaryText: 'กรุงเทพฯ' }] }),
    });
    renderApp('/');
    await ready();

    const input = screen.getByLabelText('ค้นหาจาก Google Maps');
    const word = 'เซ็นทรัลลาด';
    for (let i = 1; i <= 10; i++) fireEvent.change(input, { target: { value: word.slice(0, i) } });

    await screen.findByRole('option', { name: /ร้านใหม่/ });
    const auto = calls.filter((c) => c.path === '/places/autocomplete');
    expect(auto.length).toBeGreaterThan(0);
    expect(auto.length).toBeLessThanOrEqual(3);
    expect(new Set(auto.map((c) => (c.body as { sessionToken: string }).sessionToken)).size).toBe(1);
  });

  it('picking a search result asks Place Details with the same session, then saves and adds the place', async () => {
    const created = loc(20, 'CUSTOMER', 'ร้านใหม่');
    const calls = mockApi({
      ...masterDataHandlers,
      'POST /places/autocomplete': () => ({ body: [{ placeId: 'P1', mainText: 'ร้านใหม่', secondaryText: 'กรุงเทพฯ' }] }),
      'GET /places/': () => ({ body: { placeId: 'P1', formattedAddress: '99 ถนนใหม่', latitude: 13.9, longitude: 100.6 } }),
      'POST /locations': () => ({ status: 201, body: created }),
    });
    const user = userEvent.setup();
    renderApp('/');
    await ready();

    await user.type(screen.getByLabelText('ค้นหาจาก Google Maps'), 'ร้าน');
    await user.click(await screen.findByRole('option', { name: /ร้านใหม่/ }));
    const confirm = await screen.findByTestId('confirm-place');
    expect(within(confirm).getByText('99 ถนนใหม่')).toBeInTheDocument();
    await user.click(within(confirm).getByRole('button', { name: 'เพิ่มเป็นจุดส่ง' }));

    await waitFor(() => expect(screen.getByTestId('stop-counter')).toHaveTextContent('เลือกแล้ว 1 / 5 จุด'));
    const token = (calls.find((c) => c.path === '/places/autocomplete')!.body as { sessionToken: string }).sessionToken;
    expect(calls.some((c) => c.path === `/places/P1?sessionToken=${token}`)).toBe(true);
    expect(calls.find((c) => c.method === 'POST' && c.path === '/locations')!.body).toMatchObject({ locationType: 'CUSTOMER', name: 'ร้านใหม่', placeId: 'P1' });
  });

  it('TC-UI-05 clicking the map shows the address to confirm before adding', async () => {
    mockApi({
      ...masterDataHandlers,
      'GET /geocode/reverse': () => ({ body: { result: { formattedAddress: '1 ถนนคลิก', placeId: 'G1', latitude: 13.81, longitude: 100.56 } } }),
    });
    const user = userEvent.setup();
    renderApp('/');
    await ready();

    await user.click(screen.getByRole('button', { name: 'mock-map-click' }));

    const confirm = await screen.findByTestId('confirm-place');
    expect(within(confirm).getByText('1 ถนนคลิก')).toBeInTheDocument();
    expect(within(confirm).getByRole('button', { name: 'เพิ่มเป็นจุดส่ง' })).toBeDisabled(); // needs a name first
    await user.type(within(confirm).getByLabelText('ชื่อสถานที่'), 'จุดคลิก');
    expect(within(confirm).getByRole('button', { name: 'เพิ่มเป็นจุดส่ง' })).toBeEnabled();
  });

  it('TC-UI-06 shows the planned order with numbered markers, legs and total', async () => {
    const calls = mockApi({ ...masterDataHandlers, 'POST /trips/plan': () => ({ status: 201, body: planned([6, 4]) }) });
    const user = userEvent.setup();
    renderApp('/');
    await ready();

    await user.selectOptions(screen.getByLabelText('รถ'), '1');
    await addSaved(user, 'ลูกค้า 4');
    await addSaved(user, 'ลูกค้า 6');
    await user.click(screen.getByRole('button', { name: 'จัดเส้นทาง' }));

    const table = await screen.findByTestId('leg-table');
    const rows = within(table).getAllByRole('row').map((r) => r.textContent);
    expect(rows[2]).toContain('ลูกค้า 6');
    expect(rows[3]).toContain('ลูกค้า 4');
    expect(screen.getByTestId('total-distance')).toHaveTextContent('15.0 กม.');
    expect(screen.getAllByTestId('pin').map((p) => p.textContent)).toEqual(['W', '1', '2']);
    expect(calls.find((c) => c.path === '/trips/plan')!.body).toEqual({ vehicleId: 1, warehouseId: 1, locationIds: [4, 6] });
    expect(screen.getByRole('link', { name: 'เปิดนำทางใน Google Maps' }).getAttribute('href')).toContain('waypoints=');
  });

  it('TC-UI-08 shows the backend error message instead of a blank page', async () => {
    mockApi({
      ...masterDataHandlers,
      'POST /trips/plan': () => ({ status: 422, body: { error: { code: 'NO_ROUTE', message: 'no route to stop 1 from point 0' } } }),
    });
    const user = userEvent.setup();
    renderApp('/');
    await ready();

    await user.selectOptions(screen.getByLabelText('รถ'), '1');
    await addSaved(user, 'ลูกค้า 4');
    await user.click(screen.getByRole('button', { name: 'จัดเส้นทาง' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('no route to stop 1 from point 0');
  });

  it('TC-UI-08 explains how to fix it when the API is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('fetch failed'))));
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('npm run dev:api');
  });

  it('cannot plan without a vehicle or stops', async () => {
    mockApi(masterDataHandlers);
    renderApp('/');
    await ready();
    expect(screen.getByRole('button', { name: 'จัดเส้นทาง' })).toBeDisabled();
  });
});
