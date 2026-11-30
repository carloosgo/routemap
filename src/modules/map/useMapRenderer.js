import { useCallback, useEffect, useRef, useState } from 'react';
import { config } from '../../config.js';

const GOOGLE_LOAD_TIMEOUT_MS = 15000;
const ONLINE_SETTLE_MS = 2500;

function deviceOffline() {
  return globalThis.navigator?.onLine === false;
}

/**
 * Con internet, el mapa de Google. Sin internet (o si Google no carga), el
 * mapa abierto guardado en el teléfono, con los mismos lugares y rutas.
 */
export function useMapRenderer() {
  const googleConfigured = Boolean(config.googleMaps.webApiKey && config.googleMaps.mapId);
  const [renderer, setRenderer] = useState(() => (
    deviceOffline() || !googleConfigured ? 'offline' : 'google'
  ));
  const googleLoadedRef = useRef(false);

  useEffect(() => {
    let onlineTimer = null;
    const goOffline = () => {
      clearTimeout(onlineTimer);
      setRenderer('offline');
    };
    const goOnline = () => {
      clearTimeout(onlineTimer);
      if (!googleConfigured) return;
      // Espera a que la conexión se asiente antes de volver a Google.
      onlineTimer = setTimeout(() => {
        if (!deviceOffline()) setRenderer('google');
      }, ONLINE_SETTLE_MS);
    };
    globalThis.addEventListener?.('offline', goOffline);
    globalThis.addEventListener?.('online', goOnline);
    return () => {
      clearTimeout(onlineTimer);
      globalThis.removeEventListener?.('offline', goOffline);
      globalThis.removeEventListener?.('online', goOnline);
    };
  }, [googleConfigured]);

  // Red lenta o inestable: si Google no termina de cargar, mapa guardado.
  useEffect(() => {
    if (renderer !== 'google') return undefined;
    googleLoadedRef.current = false;
    const timer = setTimeout(() => {
      if (!googleLoadedRef.current) setRenderer('offline');
    }, GOOGLE_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [renderer]);

  const onGoogleLoadResult = useCallback((ok) => {
    googleLoadedRef.current = ok;
    if (!ok) setRenderer('offline');
  }, []);

  return { renderer, onGoogleLoadResult };
}
