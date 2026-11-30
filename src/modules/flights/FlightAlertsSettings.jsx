import { useCallback, useEffect, useState } from 'react';
import { IconBell, IconBellCheck, IconPlane, IconPlus, IconTrash } from '@tabler/icons-react';
import {
  addFlight,
  enableFlightPush,
  listFlights,
  pushSupport,
  refreshFlightPush,
  removeFlight,
  sendTestPush,
} from './flightAlertsClient.js';
import './FlightAlertsSettings.css';

function timeIn(iso, timeZone, locale) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat(locale, { timeZone: timeZone || undefined, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  } catch {
    return '';
  }
}

function dateLabel(date, locale) {
  try {
    return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
      .format(new Date(`${date}T00:00:00Z`));
  } catch {
    return date;
  }
}

function errorKey(error) {
  const code = String(error?.code || '');
  if (code.endsWith('not-found')) return 'flightAlertsNotFound';
  if (code.endsWith('invalid-argument')) return 'flightAlertsInvalid';
  if (code.endsWith('resource-exhausted')) return 'flightAlertsTooMany';
  return 'flightAlertsError';
}

/** Configuración (app): «Avisos de vuelo». Agregar vuelos y activar notificaciones. */
export function FlightAlertsSettings({ t, intlLocale, locale }) {
  const [support, setSupport] = useState(() => pushSupport());
  const [flights, setFlights] = useState([]);
  const [ident, setIdent] = useState('');
  const [date, setDate] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const lang = locale === 'en' ? 'en' : 'es';

  const reload = useCallback(() => listFlights().then(setFlights).catch(() => {}), []);

  useEffect(() => {
    reload();
    refreshFlightPush().catch(() => {});
  }, [reload]);

  const run = async (key, task) => {
    setBusy(key);
    setMessage('');
    try {
      await task();
    } catch (error) {
      setMessage(t(errorKey(error)));
    } finally {
      setBusy('');
    }
  };

  const enable = () => run('enable', async () => {
    const result = await enableFlightPush(lang);
    setSupport(result);
    if (result === 'denied') setMessage(t('flightAlertsDenied'));
  });

  const submit = (event) => {
    event.preventDefault();
    if (!ident.trim() || !date) return;
    run('add', async () => {
      await addFlight(ident, date, lang);
      setIdent('');
      setDate('');
      await reload();
    });
  };

  const remove = (id) => run(`remove-${id}`, async () => {
    await removeFlight(id);
    setFlights((list) => list.filter((flight) => flight.id !== id));
  });

  const describe = (flight) => {
    const snap = flight.snapshot || {};
    const parts = [dateLabel(flight.date, intlLocale)];
    const dep = timeIn(snap.estimatedOut || snap.scheduledOut, snap.origin?.timezone, intlLocale);
    if (dep) parts.push(t('flightAlertsDeparts', { time: dep }));
    if (snap.gateOrigin) parts.push(t('flightAlertsGate', { gate: snap.gateOrigin }));
    if (snap.status) parts.push(snap.status);
    return parts.join(' · ');
  };

  return (
    <div className="trip-settings__group flight-alerts">
      <h3 className="trip-settings__group-title">{t('flightAlertsTitle')}</h3>
      <p className="flight-alerts__hint">{t('flightAlertsHint')}</p>

      {support === 'granted' ? (
        <div className="flight-alerts__status">
          <IconBellCheck size={18} aria-hidden="true" />
          <span>{t('flightAlertsOn')}</span>
          <button type="button" className="flight-alerts__link" disabled={busy === 'test'} onClick={() => run('test', () => sendTestPush(lang))}>
            {t('flightAlertsTest')}
          </button>
        </div>
      ) : support === 'default' ? (
        <button type="button" className="flight-alerts__enable" disabled={busy === 'enable'} onClick={enable}>
          <IconBell size={18} aria-hidden="true" />
          {t('flightAlertsEnable')}
        </button>
      ) : (
        <p className="flight-alerts__hint is-warning">
          {t(support === 'denied' ? 'flightAlertsDenied' : support === 'needs-install' ? 'flightAlertsNeedsInstall' : 'flightAlertsUnsupported')}
        </p>
      )}

      <form className="flight-alerts__form" onSubmit={submit}>
        <input
          className="flight-alerts__input"
          value={ident}
          onChange={(event) => setIdent(event.target.value.toUpperCase())}
          placeholder={t('flightAlertsNumberPlaceholder')}
          aria-label={t('flightAlertsNumber')}
          autoCapitalize="characters"
          autoCorrect="off"
          maxLength={9}
        />
        <input
          className="flight-alerts__input"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          aria-label={t('flightAlertsDate')}
        />
        <button
          type="submit"
          className="flight-alerts__add"
          disabled={busy === 'add' || !ident.trim() || !date}
          aria-label={t('flightAlertsAdd')}
          title={t('flightAlertsAdd')}
        >
          <IconPlus size={18} stroke={2} aria-hidden="true" />
        </button>
      </form>
      {message && <p className="flight-alerts__hint is-warning" role="status">{message}</p>}

      {flights.length > 0 && (
        <div className="trip-settings__list">
          {flights.map((flight) => {
            const snap = flight.snapshot || {};
            const route = snap.origin?.code && snap.destination?.code ? `${snap.origin.code} → ${snap.destination.code}` : '';
            return (
              <div className={'flight-alerts__row' + (snap.cancelled ? ' is-cancelled' : '')} key={flight.id}>
                <span className="flight-alerts__icon" aria-hidden="true"><IconPlane size={18} /></span>
                <span className="flight-alerts__copy">
                  <strong>{flight.ident}{route ? ` · ${route}` : ''}</strong>
                  <small>{describe(flight)}</small>
                </span>
                <button
                  type="button"
                  className="flight-alerts__remove"
                  disabled={busy === `remove-${flight.id}`}
                  aria-label={t('flightAlertsRemove', { flight: flight.ident })}
                  title={t('flightAlertsRemove', { flight: flight.ident })}
                  onClick={() => remove(flight.id)}
                >
                  <IconTrash size={17} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
