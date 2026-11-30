import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useI18n } from '../i18n';
import { Card, ErrorBox, Loading, StatusPill } from '../components/common';
import { dateTime, usd } from '../format';
import type { GoogleApi } from '../types';

const APIS: GoogleApi[] = ['ROUTE_MATRIX', 'COMPUTE_ROUTES', 'PLACES_AUTOCOMPLETE', 'PLACE_DETAILS', 'GEOCODING'];

function monthRange(month: string) {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` };
}

export function ReportPage() {
  const { t, lang } = useI18n();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [apiFilter, setApiFilter] = useState<GoogleApi | ''>('');
  const [openId, setOpenId] = useState<string | null>(null);

  const usageQ = useQuery({ queryKey: ['usage', month], queryFn: () => api.usage(month) });
  const callsQ = useQuery({
    queryKey: ['google-calls', month, apiFilter],
    queryFn: () => api.googleCalls({ ...monthRange(month), api: apiFilter || undefined }),
  });

  return (
    <div className="stack">
      <Card
        title={t('navReport')}
        actions={
          <label className="field inline">
            <span>{t('month')}</span>
            <input id="report-month" type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          </label>
        }
      >
        {usageQ.error ? <ErrorBox error={usageQ.error} onRetry={() => void usageQ.refetch()} /> : null}
        {usageQ.isLoading ? <Loading /> : null}
        {usageQ.data ? (
          <>
            <div className="total-line">
              <span className="muted">{t('estTotal')}</span>
              <span className="big" data-testid="usage-total">
                {usd(usageQ.data.totalUsd)}
              </span>
              <span className="muted small">{t('failedCalls', { n: usageQ.data.failedCalls })}</span>
            </div>
            <div className="table-wrap">
              <table data-testid="usage-table">
                <thead>
                  <tr>
                    <th>{t('sku')}</th>
                    <th className="num">{t('calls')}</th>
                    <th className="num">{t('units')}</th>
                    <th className="num">{t('freeCap')}</th>
                    <th className="num">{t('billable')}</th>
                    <th className="num">{t('pricePer1000')}</th>
                    <th className="num">{t('cost')}</th>
                  </tr>
                </thead>
                <tbody>
                  {usageQ.data.rows.map((r) => (
                    <tr key={r.sku}>
                      <td>{r.sku}</td>
                      <td className="num">{r.calls.toLocaleString()}</td>
                      <td className="num">{r.units.toLocaleString()}</td>
                      <td className="num">{r.freePerMonth.toLocaleString()}</td>
                      <td className="num">{r.billableUnits.toLocaleString()}</td>
                      <td className="num">{r.pricePer1000 === null ? '—' : usd(r.pricePer1000)}</td>
                      <td className="num">{usd(r.costUsd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small">{t('reportNote', { d: usageQ.data.pricingCheckedAt })}</p>
          </>
        ) : null}
      </Card>

      <Card
        title={t('callLog')}
        actions={
          <select id="api-filter" value={apiFilter} onChange={(e) => setApiFilter(e.target.value as GoogleApi | '')}>
            <option value="">{t('allApis')}</option>
            {APIS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        }
      >
        {callsQ.error ? <ErrorBox error={callsQ.error} onRetry={() => void callsQ.refetch()} /> : null}
        {callsQ.data && callsQ.data.items.length === 0 ? <p className="muted">{t('noCalls')}</p> : null}
        {callsQ.data && callsQ.data.items.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('time')}</th>
                  <th>API</th>
                  <th>{t('trip')}</th>
                  <th className="num">{t('units')}</th>
                  <th>{t('status')}</th>
                  <th className="num">{t('latency')}</th>
                </tr>
              </thead>
              <tbody>
                {callsQ.data.items.map((c) => (
                  <tr key={c.id} className="clickable" onClick={() => setOpenId(c.id)}>
                    <td>{dateTime(c.calledAt, lang)}</td>
                    <td className="mono">{c.api}</td>
                    <td>{c.tripId ? `#${c.tripId}` : '—'}</td>
                    <td className="num">{c.billableUnits}</td>
                    <td>
                      <StatusPill ok={c.httpStatus !== null && c.httpStatus < 300}>{c.httpStatus ?? 'ERR'}</StatusPill>
                    </td>
                    <td className="num">{c.latencyMs} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>

      {openId ? <CallDetail id={openId} onClose={() => setOpenId(null)} /> : null}
    </div>
  );
}

function CallDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useI18n();
  const q = useQuery({ queryKey: ['google-call', id], queryFn: () => api.googleCall(id) });
  return (
    <Card
      title={q.data ? `${q.data.method} ${q.data.api}` : id}
      actions={
        <button type="button" className="btn-ghost" onClick={onClose}>
          {t('close')}
        </button>
      }
    >
      {q.error ? <ErrorBox error={q.error} /> : null}
      {q.data ? (
        <div className="stack" data-testid="call-detail">
          <div className="mono small endpoint">{q.data.url}</div>
          <div className="mono small">
            SKU: {q.data.sku} · {t('units')}: {q.data.billableUnits}
            {q.data.fieldMask ? ` · X-Goog-FieldMask: ${q.data.fieldMask}` : ''}
          </div>
          <div className="pair">
            <div>
              <div className="label">{t('request')}</div>
              <pre>{JSON.stringify(q.data.requestBody, null, 2) ?? 'null'}</pre>
            </div>
            <div>
              <div className="label">{t('response')}</div>
              {q.data.responseBodyPurged ? <p className="muted">{t('purged')}</p> : <pre>{JSON.stringify(q.data.responseBody, null, 2) ?? 'null'}</pre>}
            </div>
          </div>
        </div>
      ) : (
        <Loading />
      )}
    </Card>
  );
}
