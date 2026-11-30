import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { useI18n } from '../../i18n';
import { ErrorBox } from '../../components/common';
import type { Location, PlaceSuggestion } from '../../types';

export const MAX_STOPS = 5;
export const SEARCH_DEBOUNCE_MS = 300;

export interface PendingPlace {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  placeId: string | null;
}

export function StopPicker({
  customers,
  selected,
  onAdd,
  onRemove,
  pending,
  setPending,
}: {
  customers: Location[];
  selected: Location[];
  onAdd: (loc: Location) => void;
  onRemove: (id: number) => void;
  pending: PendingPlace | null;
  setPending: (p: PendingPlace | null) => void;
}) {
  const { t } = useI18n();
  const full = selected.length >= MAX_STOPS;
  const available = customers.filter((c) => !selected.some((s) => s.id === c.id));
  const [savedId, setSavedId] = useState('');

  return (
    <div className="stack">
      <div className="row-between">
        <strong>{t('step2')}</strong>
        <span className={full ? 'pill pill-warn' : 'pill'} data-testid="stop-counter">
          {t('stopCounter', { n: selected.length, max: MAX_STOPS })}
        </span>
      </div>

      <label className="field">
        <span>{t('pickSaved')}</span>
        <div className="inline">
          <select id="saved-location" value={savedId} disabled={full} onChange={(e) => setSavedId(e.target.value)}>
            <option value="">{t('pickSavedPlaceholder')}</option>
            {available.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={full || !savedId}
            onClick={() => {
              const loc = available.find((c) => c.id === Number(savedId));
              if (loc) onAdd(loc);
              setSavedId('');
            }}
          >
            {t('add')}
          </button>
        </div>
      </label>

      <PlaceSearch disabled={full} onPick={setPending} />
      <p className="muted small">{full ? t('maxReached') : t('orClickMap')}</p>

      {pending && !full ? <ConfirmPlace pending={pending} onCancel={() => setPending(null)} onAdded={(loc) => (setPending(null), onAdd(loc))} /> : null}

      {selected.length === 0 ? (
        <p className="muted">{t('noStops')}</p>
      ) : (
        <ol className="stop-list">
          {selected.map((s) => (
            <li key={s.id}>
              <span>{s.name}</span>
              <button type="button" className="btn-link" onClick={() => onRemove(s.id)} aria-label={`${t('remove')} ${s.name}`}>
                {t('remove')}
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function PlaceSearch({ disabled, onPick }: { disabled: boolean; onPick: (p: PendingPlace) => void }) {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [error, setError] = useState<unknown>(null);
  const session = useRef<string | null>(null); // one Places session per search (billing: see explainer)

  useEffect(() => {
    const input = text.trim();
    if (!input) {
      setSuggestions([]);
      return;
    }
    session.current ??= crypto.randomUUID();
    const token = session.current;
    const timer = setTimeout(() => {
      api
        .autocomplete(input, token)
        .then((s) => (setSuggestions(s), setError(null)))
        .catch(setError);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const choose = async (s: PlaceSuggestion) => {
    try {
      const d = await api.placeDetails(s.placeId, session.current ?? crypto.randomUUID());
      onPick({ name: s.mainText, address: d.formattedAddress, latitude: d.latitude, longitude: d.longitude, placeId: d.placeId });
    } catch (err) {
      setError(err);
    } finally {
      session.current = null; // the session ends with Place Details
      setText('');
      setSuggestions([]);
    }
  };

  return (
    <div className="field">
      <label htmlFor="place-search">{t('searchGoogle')}</label>
      <input
        id="place-search"
        type="search"
        autoComplete="off"
        placeholder={t('searchPlaceholder')}
        disabled={disabled}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {suggestions.length > 0 ? (
        <ul className="suggestions" role="listbox">
          {suggestions.map((s) => (
            <li key={s.placeId}>
              <button type="button" role="option" aria-selected="false" onClick={() => void choose(s)}>
                <strong>{s.mainText}</strong> <span className="muted small">{s.secondaryText}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <ErrorBox error={error} /> : null}
    </div>
  );
}

function ConfirmPlace({ pending, onCancel, onAdded }: { pending: PendingPlace; onCancel: () => void; onAdded: (l: Location) => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [name, setName] = useState(pending.name);
  useEffect(() => setName(pending.name), [pending]);

  const save = useMutation({
    mutationFn: () =>
      api.createLocation({
        locationType: 'CUSTOMER',
        name: name.trim(),
        address: pending.address,
        latitude: pending.latitude,
        longitude: pending.longitude,
        placeId: pending.placeId,
      }),
    onSuccess: (loc) => {
      void qc.invalidateQueries({ queryKey: ['locations'] });
      onAdded(loc);
    },
  });

  return (
    <div className="confirm" data-testid="confirm-place">
      <strong>{t('confirmPlace')}</strong>
      <label className="field">
        <span>{t('placeName')}</span>
        <input id="pending-name" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <p className="small">{pending.address}</p>
      <p className="muted small">{t('savedNote')}</p>
      <div className="inline">
        <button type="button" className="btn-primary" disabled={!name.trim() || save.isPending} onClick={() => save.mutate()}>
          {t('addStop')}
        </button>
        <button type="button" className="btn-ghost" onClick={onCancel}>
          {t('cancel')}
        </button>
      </div>
      {save.error ? <ErrorBox error={save.error} /> : null}
    </div>
  );
}
