import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useI18n } from '../i18n';
import { Card, ErrorBox, Loading } from '../components/common';
import { RouteMap, type MapPoint } from '../components/RouteMap';
import { LegTable } from './plan/RouteResult';
import { daysAgoBangkok, km, minutes, todayBangkok } from '../format';

export function HistoryPage() {
  const { id } = useParams();
  return id ? <TripDetailView id={Number(id)} /> : <TripList />;
}

function TripList() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [from, setFrom] = useState(daysAgoBangkok(30));
  const [to, setTo] = useState(todayBangkok());
  const [vehicleId, setVehicleId] = useState('');

  const vehiclesQ = useQuery({ queryKey: ['vehicles', 'all'], queryFn: () => api.vehicles() });
  const tripsQ = useQuery({
    queryKey: ['trips', from, to, vehicleId],
    queryFn: () => api.trips({ from, to, vehicleId: vehicleId ? Number(vehicleId) : undefined }),
  });

  return (
    <Card title={t('navHistory')}>
      <div className="filters">
        <label className="field">
          <span>{t('from')}</span>
          <input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="field">
          <span>{t('to')}</span>
          <input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="field">
          <span>{t('vehicle')}</span>
          <select id="history-vehicle" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
            <option value="">{t('allVehicles')}</option>
            {vehiclesQ.data?.map((v) => (
              <option key={v.id} value={v.id}>
                {v.vehicleCode} · {v.plateNumber}
              </option>
            ))}
          </select>
        </label>
      </div>

      {tripsQ.error ? <ErrorBox error={tripsQ.error} onRetry={() => void tripsQ.refetch()} /> : null}
      {tripsQ.isLoading ? <Loading /> : null}
      {tripsQ.data && tripsQ.data.items.length === 0 ? <p className="muted">{t('noTrips')}</p> : null}
      {tripsQ.data && tripsQ.data.items.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('trip')}</th>
                <th>{t('date')}</th>
                <th>{t('vehicle')}</th>
                <th>{t('warehouse')}</th>
                <th className="num">{t('stops')}</th>
                <th className="num">{t('distance')}</th>
                <th className="num">{t('legTime')}</th>
              </tr>
            </thead>
            <tbody>
              {tripsQ.data.items.map((trip) => (
                <tr key={trip.id} className="clickable" onClick={() => navigate(`/history/${trip.id}`)}>
                  <td>
                    <Link to={`/history/${trip.id}`}>#{trip.id}</Link>
                  </td>
                  <td>{trip.tripDate}</td>
                  <td>{trip.vehicle ? `${trip.vehicle.vehicleCode} · ${trip.vehicle.plateNumber}` : t('none')}</td>
                  <td>{trip.warehouse?.name ?? t('none')}</td>
                  <td className="num">{trip.stopCount}</td>
                  <td className="num">{km(trip.totalDistanceMeters, lang)}</td>
                  <td className="num">{minutes(trip.totalDurationSeconds, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Card>
  );
}

function TripDetailView({ id }: { id: number }) {
  const { t } = useI18n();
  const tripQ = useQuery({ queryKey: ['trip', id], queryFn: () => api.trip(id) });
  const redraw = useMutation({ mutationFn: () => api.redrawTrip(id) });

  if (tripQ.error) return <ErrorBox error={tripQ.error} onRetry={() => void tripQ.refetch()} />;
  if (!tripQ.data) return <Loading />;
  const trip = tripQ.data;

  const points: MapPoint[] = [];
  if (trip.warehouse) {
    points.push({ key: 'w', latitude: trip.warehouse.latitude, longitude: trip.warehouse.longitude, label: 'W', kind: 'warehouse', title: trip.warehouse.name });
  }
  for (const s of trip.stops) {
    if (s.location) {
      points.push({ key: `s${s.locationId}`, latitude: s.location.latitude, longitude: s.location.longitude, label: String(s.sequenceNumber), kind: 'stop', title: s.location.name });
    }
  }

  return (
    <div className="plan-grid">
      <Card
        title={`${t('tripNo', { id: trip.id })} · ${trip.tripDate}`}
        actions={
          <Link to="/history" className="btn-ghost">
            {t('back')}
          </Link>
        }
      >
        <p>
          {t('vehicle')}: {trip.vehicle ? `${trip.vehicle.vehicleCode} · ${trip.vehicle.vehicleName} (${trip.vehicle.plateNumber})` : t('none')}
        </p>
        <LegTable
          warehouseName={trip.warehouse?.name ?? t('none')}
          legs={trip.stops.map((s) => ({ seq: s.sequenceNumber, name: s.location?.name ?? `#${s.locationId}`, meters: s.legDistanceMeters, seconds: s.legDurationSeconds }))}
          returnMeters={trip.returnLegDistanceMeters}
          returnSeconds={null}
          totalMeters={trip.totalDistanceMeters}
          totalSeconds={trip.totalDurationSeconds}
        />
        <p className="muted small">{t('redrawNote')}</p>
        <div className="actions">
          <button type="button" className="btn-primary" disabled={redraw.isPending || !!redraw.data} onClick={() => redraw.mutate()}>
            {t('redraw')}
          </button>
        </div>
        {redraw.error ? <ErrorBox error={redraw.error} /> : null}
      </Card>
      <RouteMap points={points} encodedPolyline={redraw.data?.encodedPolyline} height={520} />
    </div>
  );
}
