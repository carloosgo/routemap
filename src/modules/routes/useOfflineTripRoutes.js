import { useEffect, useMemo } from 'react';
import { calculateRoute } from '../places/TripRouteConnections.jsx';
import { ensureLiveRoute } from './liveRouteStore.js';
import { missingOfflineRoutes } from './offlineTripRoutesModel.js';

const START_DELAY_MS = 4000;
const GAP_MS = 400;

/**
 * Con internet, calcula en segundo plano (de una en una) las rutas del viaje
 * que aún no están en el teléfono, para tenerlas con su línea, duración y
 * distancia cuando no haya red. Las que ya están no se vuelven a pedir aquí.
 */
export function useOfflineTripRoutes(trip) {
  const signature = useMemo(
    () => JSON.stringify((trip?.routeConnections || []).map((route) => [route?.fromPlaceId, route?.toPlaceId, route?.mode, route?.visible])),
    [trip?.routeConnections]
  );

  useEffect(() => {
    if (globalThis.navigator?.onLine === false) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const pending = missingOfflineRoutes(trip);
      for (const { route, origin, destination, date } of pending) {
        if (cancelled || globalThis.navigator?.onLine === false) return;
        try {
          await ensureLiveRoute(route.fromPlaceId, route.toPlaceId, route.mode, () =>
            calculateRoute(origin, destination, route.mode, date)
          );
        } catch {
          // Se reintenta en la próxima sesión.
        }
        await new Promise((resolve) => setTimeout(resolve, GAP_MS));
      }
    }, START_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // La firma cubre los cambios de rutas; `trip` se lee al momento de correr.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, trip?.id]);
}
