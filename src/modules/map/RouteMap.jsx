import { Suspense, lazy, useMemo } from 'react';
import { GooglePlacesMap } from './GooglePlacesMap.jsx';
import { itineraryMapProjectionSignature } from './itineraryMapProjection.js';
import { useMapRenderer } from './useMapRenderer.js';
import './RouteMap.css';
import './GooglePlacesMap.css';
import './ItineraryNumberMarkers.css';

// Se carga solo cuando hace falta; el service worker lo guarda con la app.
const OfflineRouteMap = lazy(() => import('./offline/OfflineRouteMap.jsx'));

export function RouteMap({
  origin,
  segments,
  places = [],
  routeConnections = [],
  addPlace,
  viewMode = 'segments',
  focusDay,
  selectedPlaceId = '',
  onSelectPlace,
}) {
  const { renderer, onGoogleLoadResult } = useMapRenderer();
  const mapSegmentsSignature = useMemo(
    () => itineraryMapProjectionSignature(origin, segments),
    [origin, segments]
  );
  const mapSegments = useMemo(
    () => JSON.parse(mapSegmentsSignature),
    [mapSegmentsSignature]
  );

  // Sin internet: el mapa abierto guardado en el teléfono (ver useMapRenderer).
  if (renderer === 'offline') {
    return (
      <Suspense fallback={<div className="geo-map-wrap offline-map-wrap" />}>
        <OfflineRouteMap segments={mapSegments} places={places} routeConnections={routeConnections}
          viewMode={viewMode} planningSegments={segments} focusDay={focusDay}
          selectedPlaceId={selectedPlaceId} onSelectPlace={onSelectPlace} />
      </Suspense>
    );
  }

  return (
    <GooglePlacesMap
      segments={mapSegments}
      places={places}
      routeConnections={routeConnections}
      addPlace={addPlace}
      viewMode={viewMode}
      planningSegments={segments}
      focusDay={focusDay}
      selectedPlaceId={selectedPlaceId}
      onSelectPlace={onSelectPlace}
      onLoadResult={onGoogleLoadResult}
    />
  );
}
