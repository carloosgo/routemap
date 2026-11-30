import { useEffect, useMemo, useState } from 'react';
import { IconCircleCheck, IconDownload, IconRefresh } from '@tabler/icons-react';
import {
  downloadZone,
  offlineZonesForTrip,
  useOfflineMapVersion,
  zoneStatus,
} from './offlineMapTiles.js';

function formatSize(bytes, locale) {
  const megabytes = Math.max(0.1, (Number(bytes) || 0) / (1024 * 1024));
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: megabytes < 10 ? 1 : 0 }).format(megabytes)} MB`;
}

function useOnline() {
  const [online, setOnline] = useState(() => globalThis.navigator?.onLine !== false);
  useEffect(() => {
    const update = () => setOnline(globalThis.navigator?.onLine !== false);
    globalThis.addEventListener?.('online', update);
    globalThis.addEventListener?.('offline', update);
    return () => {
      globalThis.removeEventListener?.('online', update);
      globalThis.removeEventListener?.('offline', update);
    };
  }, []);
  return online;
}

/**
 * Configuración (app): «Mapa sin conexión», una fila por ciudad del viaje con
 * su botón de descarga. Cada descarga la inicia la persona.
 */
export function OfflineMapSettings({ trip, t, intlLocale }) {
  useOfflineMapVersion();
  const online = useOnline();
  const zones = useMemo(() => offlineZonesForTrip(trip), [trip]);

  return (
    <div className="trip-settings__group offline-map-settings">
      <h3 className="trip-settings__group-title">{t('offlineMapTitle')}</h3>
      <p className="offline-map-settings__hint">{t('offlineMapHint')}</p>
      {!zones.length ? (
        <p className="offline-map-settings__hint">{t('offlineMapNoCities')}</p>
      ) : (
        <div className="trip-settings__list">
          {zones.map((zone) => {
            const status = zoneStatus(zone.key);
            const percent = status.total ? Math.floor((status.done / status.total) * 100) : 0;
            const detail = status.state === 'downloading'
              ? t('offlineMapProgress', { percent })
              : status.state === 'ready'
                ? t('offlineMapReady', { size: formatSize(status.bytes, intlLocale) })
                : status.state === 'partial'
                  ? t('offlineMapPartial', { size: formatSize(status.bytes, intlLocale) })
                  : status.state === 'error'
                    ? t('offlineMapError')
                    : t('offlineMapIdle');
            const city = zone.name || t('city');
            const ready = status.state === 'ready';
            const busy = status.state === 'downloading';
            const Icon = ready ? IconRefresh : IconDownload;
            return (
              <div className={'offline-map-settings__row is-' + status.state} key={zone.key}>
                <span className="offline-map-settings__state" aria-hidden="true">
                  {ready && <IconCircleCheck size={18} />}
                </span>
                <span className="offline-map-settings__copy">
                  <strong>{city}</strong>
                  <small>
                    {detail}
                    {zone.places.length ? ` · ${t('offlineMapPlaces', { count: zone.places.length })}` : ''}
                  </small>
                  {busy && (
                    <span className="offline-map-settings__bar" aria-hidden="true">
                      <span style={{ width: `${percent}%` }} />
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  className="offline-map-settings__button"
                  disabled={busy || !online}
                  aria-label={t(ready ? 'offlineMapUpdate' : 'offlineMapDownload', { city })}
                  title={online ? t(ready ? 'offlineMapUpdate' : 'offlineMapDownload', { city }) : t('offlineMapNeedsInternet')}
                  onClick={() => downloadZone(zone)}
                >
                  <Icon size={18} stroke={1.9} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
      {!online && <p className="offline-map-settings__hint">{t('offlineMapNeedsInternet')}</p>}
    </div>
  );
}
