import type { ReactNode } from 'react';
import { ApiError } from '../api';
import { useI18n } from '../i18n';

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useI18n();
  const message =
    error instanceof ApiError && error.code === 'NETWORK' ? t('errorNetwork') : error instanceof Error ? error.message : String(error);
  return (
    <div className="error" role="alert">
      <strong>{t('errorPrefix')}:</strong> {message}
      {onRetry ? (
        <button type="button" className="btn-link" onClick={onRetry}>
          {t('retry')}
        </button>
      ) : null}
    </div>
  );
}

export function Loading() {
  const { t } = useI18n();
  return <p className="muted">{t('loading')}</p>;
}

export function Card({ title, actions, children }: { title: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      <header className="card-head">
        <h2>{title}</h2>
        {actions}
      </header>
      {children}
    </section>
  );
}

export function StatusPill({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <span className={ok ? 'pill pill-ok' : 'pill pill-off'}>{children}</span>;
}
