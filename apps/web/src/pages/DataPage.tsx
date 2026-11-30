import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import { useI18n } from '../i18n';
import { Card, ErrorBox, Loading, StatusPill } from '../components/common';
import type { LocationType } from '../types';

export function DataPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<'vehicles' | 'locations'>('vehicles');
  return (
    <div className="stack">
      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'vehicles'} onClick={() => setTab('vehicles')}>
          {t('vehicles')}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'locations'} onClick={() => setTab('locations')}>
          {t('locations')}
        </button>
      </div>
      {tab === 'vehicles' ? <VehiclesPanel /> : <LocationsPanel />}
    </div>
  );
}

function VehiclesPanel() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const vehiclesQ = useQuery({ queryKey: ['vehicles', 'all'], queryFn: () => api.vehicles() });
  const warehousesQ = useQuery({ queryKey: ['locations', 'WAREHOUSE'], queryFn: () => api.locations({ type: 'WAREHOUSE', active: true }) });
  const refresh = () => void qc.invalidateQueries({ queryKey: ['vehicles'] });

  const update = useMutation({
    mutationFn: (v: { id: number; body: Parameters<typeof api.updateVehicle>[1] }) => api.updateVehicle(v.id, v.body),
    onSuccess: refresh,
  });

  const [form, setForm] = useState({ vehicleCode: '', vehicleName: '', plateNumber: '', driverName: '', homeWarehouseLocationId: '' });
  const create = useMutation({
    mutationFn: () =>
      api.createVehicle({
        vehicleCode: form.vehicleCode,
        vehicleName: form.vehicleName,
        plateNumber: form.plateNumber,
        driverName: form.driverName || null,
        homeWarehouseLocationId: Number(form.homeWarehouseLocationId),
      }),
    onSuccess: () => {
      setForm({ vehicleCode: '', vehicleName: '', plateNumber: '', driverName: '', homeWarehouseLocationId: '' });
      refresh();
    },
  });

  if (vehiclesQ.error || warehousesQ.error) return <ErrorBox error={vehiclesQ.error ?? warehousesQ.error} />;
  if (!vehiclesQ.data || !warehousesQ.data) return <Loading />;
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = (e: FormEvent) => (e.preventDefault(), create.mutate());

  return (
    <Card title={t('vehicles')}>
      <div className="table-wrap">
        <table data-testid="vehicles-table">
          <thead>
            <tr>
              <th>{t('code')}</th>
              <th>{t('name')}</th>
              <th>{t('plate')}</th>
              <th>{t('driver')}</th>
              <th>{t('homeWarehouse')}</th>
              <th>{t('status')}</th>
            </tr>
          </thead>
          <tbody>
            {vehiclesQ.data.map((v) => (
              <tr key={v.id}>
                <td>{v.vehicleCode}</td>
                <td>{v.vehicleName}</td>
                <td>{v.plateNumber}</td>
                <td>{v.driverName ?? '—'}</td>
                <td>
                  <select
                    aria-label={`${t('homeWarehouse')} ${v.vehicleCode}`}
                    value={v.homeWarehouseLocationId}
                    onChange={(e) => update.mutate({ id: v.id, body: { homeWarehouseLocationId: Number(e.target.value) } })}
                  >
                    {warehousesQ.data.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <StatusPill ok={v.isActive}>{v.isActive ? t('active') : t('inactive')}</StatusPill>{' '}
                  <button type="button" className="btn-link" onClick={() => update.mutate({ id: v.id, body: { isActive: !v.isActive } })}>
                    {v.isActive ? t('deactivate') : t('activate')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {update.error ? <ErrorBox error={update.error} /> : null}

      <form className="form-grid" onSubmit={submit} aria-label={t('addVehicle')}>
        <strong className="span-all">{t('addVehicle')}</strong>
        <label className="field">
          <span>{t('code')}</span>
          <input id="v-code" required value={form.vehicleCode} onChange={set('vehicleCode')} />
        </label>
        <label className="field">
          <span>{t('name')}</span>
          <input id="v-name" required value={form.vehicleName} onChange={set('vehicleName')} />
        </label>
        <label className="field">
          <span>{t('plate')}</span>
          <input id="v-plate" required value={form.plateNumber} onChange={set('plateNumber')} />
        </label>
        <label className="field">
          <span>{t('driver')}</span>
          <input id="v-driver" value={form.driverName} onChange={set('driverName')} />
        </label>
        <label className="field">
          <span>{t('homeWarehouse')}</span>
          <select id="v-home" required value={form.homeWarehouseLocationId} onChange={set('homeWarehouseLocationId')}>
            <option value="">—</option>
            {warehousesQ.data.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {t('save')}
          </button>
        </div>
        {create.error ? <ErrorBox error={create.error} /> : null}
      </form>
    </Card>
  );
}

function LocationsPanel() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const locationsQ = useQuery({ queryKey: ['locations', 'all'], queryFn: () => api.locations() });
  const refresh = () => void qc.invalidateQueries({ queryKey: ['locations'] });
  const update = useMutation({ mutationFn: (v: { id: number; isActive: boolean }) => api.updateLocation(v.id, { isActive: v.isActive }), onSuccess: refresh });

  const empty = { locationType: 'CUSTOMER' as LocationType, name: '', address: '', latitude: '', longitude: '' };
  const [form, setForm] = useState(empty);
  const create = useMutation({
    mutationFn: () =>
      api.createLocation({ locationType: form.locationType, name: form.name, address: form.address, latitude: Number(form.latitude), longitude: Number(form.longitude) }),
    onSuccess: () => (setForm(empty), refresh()),
  });

  if (locationsQ.error) return <ErrorBox error={locationsQ.error} />;
  if (!locationsQ.data) return <Loading />;
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Card title={t('locations')}>
      <div className="table-wrap">
        <table data-testid="locations-table">
          <thead>
            <tr>
              <th>{t('type')}</th>
              <th>{t('name')}</th>
              <th>{t('address')}</th>
              <th className="num">{t('latitude')}</th>
              <th className="num">{t('longitude')}</th>
              <th>{t('status')}</th>
            </tr>
          </thead>
          <tbody>
            {locationsQ.data.map((l) => (
              <tr key={l.id}>
                <td>{t(l.locationType === 'WAREHOUSE' ? 'typeWAREHOUSE' : 'typeCUSTOMER')}</td>
                <td>{l.name}</td>
                <td className="small">{l.address}</td>
                <td className="num">{l.latitude.toFixed(4)}</td>
                <td className="num">{l.longitude.toFixed(4)}</td>
                <td>
                  <StatusPill ok={l.isActive}>{l.isActive ? t('active') : t('inactive')}</StatusPill>{' '}
                  <button type="button" className="btn-link" onClick={() => update.mutate({ id: l.id, isActive: !l.isActive })}>
                    {l.isActive ? t('deactivate') : t('activate')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="form-grid" onSubmit={(e) => (e.preventDefault(), create.mutate())} aria-label={t('addLocation')}>
        <strong className="span-all">{t('addLocation')}</strong>
        <label className="field">
          <span>{t('type')}</span>
          <select id="l-type" value={form.locationType} onChange={set('locationType')}>
            <option value="CUSTOMER">{t('typeCUSTOMER')}</option>
            <option value="WAREHOUSE">{t('typeWAREHOUSE')}</option>
          </select>
        </label>
        <label className="field">
          <span>{t('name')}</span>
          <input id="l-name" required value={form.name} onChange={set('name')} />
        </label>
        <label className="field span-2">
          <span>{t('address')}</span>
          <input id="l-address" required value={form.address} onChange={set('address')} />
        </label>
        <label className="field">
          <span>{t('latitude')}</span>
          <input id="l-lat" required type="number" step="any" min={-90} max={90} value={form.latitude} onChange={set('latitude')} />
        </label>
        <label className="field">
          <span>{t('longitude')}</span>
          <input id="l-lng" required type="number" step="any" min={-180} max={180} value={form.longitude} onChange={set('longitude')} />
        </label>
        <div className="field">
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {t('save')}
          </button>
        </div>
        {create.error ? <ErrorBox error={create.error} /> : null}
      </form>
    </Card>
  );
}
