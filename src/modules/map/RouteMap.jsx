import { Suspense, lazy, useMemo } from 'react';
import { GooglePlacesMap } from './GooglePlacesMap.jsx';
import { itineraryMapProjectionSignature } from './itineraryMapProjection.js';
import { MapErrorBoundary } from './MapErrorBoundary.jsx';
import { useMapRenderer } from './useMapRenderer.js';
import './RouteMap.css';
import './GooglePlacesMap.css';
import './ItineraryNumberMarkers.css';

const OfflineRouteMap = lazy(() => import('./offline/OfflineRouteMap.jsx')); // aparte; el SW lo guarda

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
  const blank = <div className="geo-map-wrap offline-map-wrap" />;
  if (renderer === 'offline') {
    return (
      <MapErrorBoundary fallback={blank}><Suspense fallback={blank}>
        <OfflineRouteMap segments={mapSegments} places={places} routeConnections={routeConnections}
          viewMode={viewMode} planningSegments={segments} focusDay={focusDay}
          selectedPlaceId={selectedPlaceId} onSelectPlace={onSelectPlace} />
      </Suspense></MapErrorBoundary>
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
