import { groupPlacesByItineraryDay } from '../trips/globalTripDayPlanning.js';
import { isPlaced } from '../trips/tripModel.js';
import { hasSavedRoute } from './liveRouteStore.js';

/**
 * Pendientes para usar el viaje sin internet: rutas elegidas («Elegir cómo
 * llegar») que este teléfono nunca calculó, con la fecha de su día.
 */
export function missingOfflineRoutes(trip, hasSaved = hasSavedRoute) {
  const places = Array.isArray(trip?.places) ? trip.places : [];
  const byId = new Map(places.map((place) => [place.id, place]));
  const dateById = new Map();
  try {
    groupPlacesByItineraryDay(places, trip?.segments || []).groups.forEach((day) => {
      day.places.forEach((place) => dateById.set(place.id, day.date || ''));
    });
  } catch {
    // Fechas incompletas: se calcula con la fecha de hoy.
  }
  return (Array.isArray(trip?.routeConnections) ? trip.routeConnections : [])
    .filter((route) => route && route.visible !== false && route.mode && !route.geometry)
    .map((route) => ({
      route,
      origin: byId.get(route.fromPlaceId),
      destination: byId.get(route.toPlaceId),
      date: dateById.get(route.fromPlaceId) || '',
    }))
    .filter(({ origin, destination, route }) => isPlaced(origin)
      && isPlaced(destination)
      && !hasSaved(route.fromPlaceId, route.toPlaceId, route.mode));
}
