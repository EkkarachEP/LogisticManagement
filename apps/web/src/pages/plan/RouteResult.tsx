import { useI18n } from '../../i18n';
import { Card } from '../../components/common';
import { googleMapsDirectionsUrl, km, minutes } from '../../format';
import type { PlannedTrip } from '../../types';

export function RouteResult({ trip, onReset }: { trip: PlannedTrip; onReset: () => void }) {
  const { t } = useI18n();
  const nav = googleMapsDirectionsUrl([trip.warehouse, ...trip.stops.map((s) => s.location), trip.warehouse]);

  return (
    <Card title={`${t('step3')} · ${t('tripNo', { id: trip.id })}`}>
      <LegTable
        warehouseName={trip.warehouse.name}
        legs={trip.stops.map((s) => ({ seq: s.sequenceNumber, name: s.location.name, meters: s.legDistanceMeters, seconds: s.legDurationSeconds }))}
        returnMeters={trip.returnLegDistanceMeters}
        returnSeconds={trip.returnLegDurationSeconds}
        totalMeters={trip.totalDistanceMeters}
        totalSeconds={trip.totalDurationSeconds}
      />
      <p className="muted small">{t('timeNote')}</p>
      <div className="actions">
        <a className="btn-primary" href={nav} target="_blank" rel="noreferrer">
          {t('openInGoogleMaps')}
        </a>
        <button type="button" className="btn-ghost" onClick={onReset}>
          {t('planAnother')}
        </button>
      </div>
    </Card>
  );
}

export function LegTable(props: {
  warehouseName: string;
  legs: { seq: number; name: string; meters: number; seconds: number | null }[];
  returnMeters: number;
  returnSeconds: number | null;
  totalMeters: number;
  totalSeconds: number | null;
}) {
  const { t, lang } = useI18n();
  return (
    <div className="table-wrap">
      <table data-testid="leg-table">
        <thead>
          <tr>
            <th>{t('order')}</th>
            <th>{t('place')}</th>
            <th className="num">{t('legDistance')}</th>
            <th className="num">{t('legTime')}</th>
          </tr>
        </thead>
        <tbody>
          <tr className="muted">
            <td>W</td>
            <td>{props.warehouseName}</td>
            <td className="num">—</td>
            <td className="num">—</td>
          </tr>
          {props.legs.map((l) => (
            <tr key={l.seq}>
              <td>
                <span className="seq">{l.seq}</span>
              </td>
              <td>{l.name}</td>
              <td className="num">{km(l.meters, lang)}</td>
              <td className="num">{minutes(l.seconds, lang)}</td>
            </tr>
          ))}
          <tr>
            <td>W</td>
            <td>{t('returnLeg')}</td>
            <td className="num">{km(props.returnMeters, lang)}</td>
            <td className="num">{minutes(props.returnSeconds, lang)}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2}>{t('total')}</td>
            <td className="num" data-testid="total-distance">
              {km(props.totalMeters, lang)}
            </td>
            <td className="num">{minutes(props.totalSeconds, lang)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
