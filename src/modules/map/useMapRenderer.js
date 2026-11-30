import { useCallback, useEffect, useRef, useState } from 'react';
import { config } from '../../config.js';

const GOOGLE_LOAD_TIMEOUT_MS = 15000;
const ONLINE_SETTLE_MS = 2500;
const PROBE_INTERVAL_MS = 15000;
const PROBE_TIMEOUT_MS = 4000;

function deviceOffline() {
  return globalThis.navigator?.onLine === false;
}

/**
 * ¿Hay red de verdad? En iPhone `navigator.onLine` puede seguir en true sin
 * datos (wifi sin internet, señal perdida). Se pide al propio sitio un archivo
 * que el service worker no intercepta; cualquier respuesta cuenta como red.
 */
export async function probeNetwork(fetchImpl = globalThis.fetch) {
  if (deviceOffline()) return false;
  if (typeof fetchImpl !== 'function') return true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    await fetchImpl(`/sw.js?probe=${Date.now()}`, { method: 'HEAD', cache: 'no-store', signal: controller.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Con internet, el mapa de Google. Sin internet (o si Google no carga), el
 * mapa abierto guardado en el teléfono, con los mismos lugares y rutas.
 * `reason` distingue «sin red» (vuelve solo a Google) de «Google falló»
 * (reintenta solo cuando el teléfono avisa que volvió la red).
 */
export function useMapRenderer() {
  const googleConfigured = Boolean(config.googleMaps.webApiKey && config.googleMaps.mapId);
  const [state, setState] = useState(() => (
    deviceOffline() || !googleConfigured
      ? { renderer: 'offline', reason: googleConfigured ? 'network' : 'config' }
      : { renderer: 'google', reason: '' }
  ));
  const renderer = state.renderer;
  const stateRef = useRef(state);
  stateRef.current = state;
  const googleLoadedRef = useRef(false);

  const showOffline = useCallback((reason) => {
    setState((current) => (current.renderer === 'offline' && current.reason === reason
      ? current
      : { renderer: 'offline', reason }));
  }, []);

  // Con red, el mapa sin conexión se carga en memoria de antemano: si la señal
  // se pierde con la app abierta, ya no depende de pedir su archivo.
  useEffect(() => {
    const timer = setTimeout(() => {
      import('./offline/OfflineRouteMap.jsx').catch(() => {});
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let onlineTimer = null;
    let probing = false;
    const goOffline = () => {
      clearTimeout(onlineTimer);
      showOffline('network');
    };
    const goOnline = () => {
      clearTimeout(onlineTimer);
      if (!googleConfigured) return;
      // Espera a que la conexión se asiente antes de volver a Google.
      onlineTimer = setTimeout(async () => {
        if (await probeNetwork()) setState({ renderer: 'google', reason: '' });
      }, ONLINE_SETTLE_MS);
    };
    const probe = async () => {
      if (probing || !googleConfigured || globalThis.document?.visibilityState === 'hidden') return;
      probing = true;
      const online = await probeNetwork();
      probing = false;
      const current = stateRef.current;
      if (!online) {
        goOffline();
      } else if (current.renderer === 'offline' && current.reason === 'network') {
        setState({ renderer: 'google', reason: '' });
      }
    };
    const interval = globalThis.setInterval(probe, PROBE_INTERVAL_MS);
    globalThis.addEventListener?.('offline', goOffline);
    globalThis.addEventListener?.('online', goOnline);
    globalThis.document?.addEventListener?.('visibilitychange', probe);
    return () => {
      clearTimeout(onlineTimer);
      globalThis.clearInterval(interval);
      globalThis.removeEventListener?.('offline', goOffline);
      globalThis.removeEventListener?.('online', goOnline);
      globalThis.document?.removeEventListener?.('visibilitychange', probe);
    };
  }, [googleConfigured, showOffline]);

  // Red lenta o inestable: si Google no termina de cargar, mapa guardado.
  useEffect(() => {
    if (renderer !== 'google') return undefined;
    googleLoadedRef.current = false;
    const timer = setTimeout(async () => {
      if (googleLoadedRef.current) return;
      showOffline((await probeNetwork()) ? 'google' : 'network');
    }, GOOGLE_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [renderer, showOffline]);

  const onGoogleLoadResult = useCallback(async (ok) => {
    googleLoadedRef.current = ok;
    if (!ok) showOffline((await probeNetwork()) ? 'google' : 'network');
  }, [showOffline]);

  return { renderer, onGoogleLoadResult };
}
