import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useI18n } from '../i18n';
import { Card, ErrorBox, Loading } from '../components/common';
import { RouteMap, type MapPoint } from '../components/RouteMap';
import { StopPicker, MAX_STOPS, type PendingPlace } from './plan/StopPicker';
import { RouteResult } from './plan/RouteResult';
import type { Location } from '../types';

export function PlanPage() {
  const { t } = useI18n();
  const vehiclesQ = useQuery({ queryKey: ['vehicles', 'active'], queryFn: () => api.vehicles({ active: true }) });
  const warehousesQ = useQuery({ queryKey: ['locations', 'WAREHOUSE'], queryFn: () => api.locations({ type: 'WAREHOUSE', active: true }) });
  const customersQ = useQuery({ queryKey: ['locations', 'CUSTOMER'], queryFn: () => api.locations({ type: 'CUSTOMER', active: true }) });

  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [warehouseId, setWarehouseId] = useState<number | null>(null);
  const [stops, setStops] = useState<Location[]>([]);
  const [pending, setPending] = useState<PendingPlace | null>(null);
  const [geoError, setGeoError] = useState<unknown>(null);

  const plan = useMutation({
    mutationFn: () => api.planTrip({ vehicleId: vehicleId!, warehouseId: warehouseId ?? undefined, locationIds: stops.map((s) => s.id) }),
  });

  const warehouse = warehousesQ.data?.find((w) => w.id === warehouseId) ?? null;

  const points: MapPoint[] = useMemo(() => {
    if (plan.data) {
      const w = plan.data.warehouse;
      return [
        { key: 'w', latitude: w.latitude, longitude: w.longitude, label: 'W', kind: 'warehouse', title: w.name },
        ...plan.data.stops.map((s) => ({
          key: `s${s.location.id}`,
          latitude: s.location.latitude,
          longitude: s.location.longitude,
          label: String(s.sequenceNumber),
          kind: 'stop' as const,
          title: s.location.name,
        })),
      ];
    }
    const out: MapPoint[] = [];
    if (warehouse) out.push({ key: 'w', latitude: warehouse.latitude, longitude: warehouse.longitude, label: 'W', kind: 'warehouse', title: warehouse.name });
    for (const s of stops) out.push({ key: `s${s.id}`, latitude: s.latitude, longitude: s.longitude, label: '•', kind: 'pending', title: s.name });
    if (pending) out.push({ key: 'p', latitude: pending.latitude, longitude: pending.longitude, label: '?', kind: 'pending', title: pending.address });
    return out;
  }, [plan.data, warehouse, stops, pending]);

  const onMapClick = async (lat: number, lng: number) => {
    if (plan.data || stops.length >= MAX_STOPS) return;
    setGeoError(null);
    try {
      const { result } = await api.reverseGeocode(lat, lng);
      if (!result) return setGeoError(new Error(t('noAddress')));
      setPending({ name: '', address: result.formattedAddress, latitude: lat, longitude: lng, placeId: result.placeId || null });
    } catch (err) {
      setGeoError(err);
    }
  };

  const reset = () => {
    plan.reset();
    setStops([]);
    setPending(null);
  };

  const loadError = vehiclesQ.error ?? warehousesQ.error ?? customersQ.error;
  if (loadError) return <ErrorBox error={loadError} onRetry={() => (vehiclesQ.refetch(), warehousesQ.refetch(), customersQ.refetch())} />;
  if (!vehiclesQ.data || !warehousesQ.data || !customersQ.data) return <Loading />;

  return (
    <div className="plan-grid">
      <div className="stack">
        <Card title={t('step1')}>
          <div className="stack">
            <label className="field">
              <span>{t('vehicle')}</span>
              <select
                id="vehicle"
                value={vehicleId ?? ''}
                disabled={!!plan.data}
                onChange={(e) => {
                  const v = vehiclesQ.data.find((x) => x.id === Number(e.target.value));
                  setVehicleId(v?.id ?? null);
                  setWarehouseId(v?.homeWarehouseLocationId ?? null);
                }}
              >
                <option value="">{t('selectVehicle')}</option>
                {vehiclesQ.data.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vehicleCode} · {v.vehicleName} ({v.plateNumber})
                  </option>
                ))}
              </select>
            </label>
            <div className="field">
              <label htmlFor="warehouse">{t('warehouse')}</label>
              <select
                id="warehouse"
                aria-describedby="warehouse-hint"
                value={warehouseId ?? ''}
                disabled={!vehicleId || !!plan.data}
                onChange={(e) => setWarehouseId(Number(e.target.value))}
              >
                {warehousesQ.data.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <span id="warehouse-hint" className="muted small">
                {t('homeWarehouseHint')}
              </span>
            </div>
          </div>
        </Card>

        {plan.data ? (
          <RouteResult trip={plan.data} onReset={reset} />
        ) : (
          <Card title={t('step2')}>
            <StopPicker
              customers={customersQ.data}
              selected={stops}
              onAdd={(loc) => setStops((s) => (s.length < MAX_STOPS && !s.some((x) => x.id === loc.id) ? [...s, loc] : s))}
              onRemove={(id) => setStops((s) => s.filter((x) => x.id !== id))}
              pending={pending}
              setPending={setPending}
            />
            {geoError ? <ErrorBox error={geoError} /> : null}
            <div className="actions">
              <button type="button" className="btn-primary" disabled={!vehicleId || stops.length === 0 || plan.isPending} onClick={() => plan.mutate()}>
                {plan.isPending ? t('planning') : t('planRoute')}
              </button>
            </div>
            {plan.error ? <ErrorBox error={plan.error} /> : null}
          </Card>
        )}
      </div>
      <RouteMap points={points} encodedPolyline={plan.data?.encodedPolyline} onMapClick={onMapClick} height={560} />
    </div>
  );
}
