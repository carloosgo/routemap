import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { IconStack2 } from '@tabler/icons-react';
import { colorForIndex, config } from '../../../config.js';
import { useTranslation } from '../../../i18n/index.jsx';
import { capitalizeFirst } from '../../../shared/utils.js';
import { placeColor, placeCountryColors, placeDayIndex, stopColor } from '../../places/placesDayModel.js';
import { useLiveRoutesVersion, withLiveGeometry } from '../../routes/liveRouteStore.js';
import { transitStopOffsets, useTransitStopsVersion } from '../../routes/transitStops.js';
import { isPlaced } from '../../trips/tripModel.js';
import { itineraryCityContent } from '../itineraryCityMarker.js';
import {
  MY_ROUTE_COLORS,
  arcPath,
  declutterPlaceLabels,
  middlePoint,
  numberedPlaceMarker,
  routeDrawSegments,
  transitBadgeElement,
} from '../myRoutesMapStyle.js';
import { savedPlacePopup } from '../placeMapDom.js';
import { buildMapFeatureData, cityKey } from '../routeMapModel.js';
import { UserLocationButton } from '../UserLocationButton.jsx';
import {
  metersPerPixel,
  updateUserLocationElement,
  useUserLocation,
  userLocationElement,
} from '../userLocation.js';
import { atlasOfflineStyle } from './atlasOfflineStyle.js';
import { registerOfflineMapProtocols } from './offlineMapTiles.js';
import './OfflineRouteMap.css';

/**
 * Mapa sin conexión. Mismas props que GooglePlacesMap: dibuja el Itinerario
 * (ciudades numeradas y trazo punteado) y Mis rutas (paradas numeradas, rutas
 * guardadas por modo, arcos pendientes y estaciones) sobre el mapa abierto
 * guardado en el teléfono, más el punto azul de «Mi ubicación».
 */

const EMPTY = Object.freeze({ type: 'FeatureCollection', features: [] });

function geometryPaths(geometry) {
  if (geometry?.type === 'LineString') return [geometry.coordinates || []];
  if (geometry?.type === 'MultiLineString') return geometry.coordinates || [];
  return [];
}

function lngLatPath(coordinates) {
  return (coordinates || [])
    .filter((point) => Array.isArray(point) && point.length >= 2)
    .map(([lng, lat]) => [Number(lng), Number(lat)])
    .filter(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat));
}

function line(coordinates, properties) {
  return { type: 'Feature', properties, geometry: { type: 'LineString', coordinates } };
}

function point(coordinates, properties) {
  return { type: 'Feature', properties, geometry: { type: 'Point', coordinates } };
}

/** Punto a una fracción de la longitud de la línea (estaciones intermedias). */
function pointAlong(coordinates, fraction) {
  const lengths = [];
  let total = 0;
  for (let index = 1; index < coordinates.length; index += 1) {
    const [ax, ay] = coordinates[index - 1];
    const [bx, by] = coordinates[index];
    const length = Math.hypot((bx - ax) * Math.cos((ay * Math.PI) / 180), by - ay);
    lengths.push(length);
    total += length;
  }
  let target = total * fraction;
  for (let index = 0; index < lengths.length; index += 1) {
    if (target <= lengths[index] || index === lengths.length - 1) {
      const step = lengths[index] ? Math.min(1, target / lengths[index]) : 0;
      const [ax, ay] = coordinates[index];
      const [bx, by] = coordinates[index + 1];
      return [ax + (bx - ax) * step, ay + (by - ay) * step];
    }
    target -= lengths[index];
  }
  return coordinates[0];
}

/** Envoltorio: MapLibre usa `transform` del elemento para posicionarlo. */
function markerHost(content) {
  const host = document.createElement('div');
  host.className = 'offline-map-marker';
  host.append(content);
  return host;
}

function removeMarkers(ref) {
  ref.current.forEach((marker) => marker.remove());
  ref.current = [];
}

function placeLabel(place, t) {
  return place.name || place.userLabel || t('place');
}

function addAtlasLayers(map) {
  map.addSource('atlas-itinerary', { type: 'geojson', data: EMPTY });
  map.addSource('atlas-routes', { type: 'geojson', data: EMPTY });
  map.addSource('atlas-pending', { type: 'geojson', data: EMPTY });
  map.addSource('atlas-stations', { type: 'geojson', data: EMPTY });

  map.addLayer({
    id: 'atlas-itinerary-line',
    type: 'line',
    source: 'atlas-itinerary',
    paint: { 'line-color': '#111111', 'line-width': 1, 'line-dasharray': [4, 6] },
  });
  map.addLayer({
    id: 'atlas-pending-line',
    type: 'line',
    source: 'atlas-pending',
    paint: { 'line-color': MY_ROUTE_COLORS.pending, 'line-opacity': 0.85, 'line-width': 2, 'line-dasharray': [2, 2] },
  });
  map.addLayer({
    id: 'atlas-route-casing',
    type: 'line',
    source: 'atlas-routes',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': MY_ROUTE_COLORS.casing,
      'line-opacity': 0.95,
      'line-width': ['match', ['get', 'kind'], 'walk', 7, 'transit', 10, 'bicycle', 8, 9],
    },
  });
  map.addLayer({
    id: 'atlas-route-solid',
    type: 'line',
    source: 'atlas-routes',
    filter: ['!', ['in', ['get', 'kind'], ['literal', ['walk', 'bicycle']]]],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': ['match', ['get', 'kind'], 'transit', 5.5, 5],
    },
  });
  map.addLayer({
    id: 'atlas-route-walk',
    type: 'line',
    source: 'atlas-routes',
    filter: ['==', ['get', 'kind'], 'walk'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': MY_ROUTE_COLORS.walk, 'line-width': 4.4, 'line-dasharray': [0, 2] },
  });
  map.addLayer({
    id: 'atlas-route-bicycle',
    type: 'line',
    source: 'atlas-routes',
    filter: ['==', ['get', 'kind'], 'bicycle'],
    paint: { 'line-color': MY_ROUTE_COLORS.bicycle, 'line-width': 3.5, 'line-dasharray': [2, 2.3] },
  });
  map.addLayer({
    id: 'atlas-stations',
    type: 'circle',
    source: 'atlas-stations',
    paint: {
      'circle-radius': 4.5,
      'circle-color': '#ffffff',
      'circle-stroke-color': ['get', 'color'],
      'circle-stroke-width': 2.5,
    },
  });
}

export default function OfflineRouteMap({
  segments = [],
  places = [],
  routeConnections = [],
  viewMode = 'segments',
  planningSegments = [],
  focusDay = null,
  selectedPlaceId = '',
  onSelectPlace,
}) {
  const { t, intlLocale } = useTranslation();
  const liveRoutesVersion = useLiveRoutesVersion();
  const transitStopsVersion = useTransitStopsVersion();
  const userLocation = useUserLocation();
  const wrapRef = useRef(null);
  const nodeRef = useRef(null);
  const mapRef = useRef(null);
  const cityMarkersRef = useRef([]);
  const placeMarkersRef = useRef([]);
  const badgeMarkersRef = useRef([]);
  const popupRef = useRef(null);
  const userMarkerRef = useRef(null);
  const lastViewportKeyRef = useRef(null);
  const lastFocusedDayRef = useRef(undefined);
  const [ready, setReady] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [showOtherDays, setShowOtherDays] = useState(true);
  const placesActive = viewMode === 'places';

  const planningSegmentById = useMemo(
    () => new Map((planningSegments || []).map((segment) => [segment.id, segment])),
    [planningSegments]
  );
  const placeColors = useMemo(() => placeCountryColors(planningSegments, places), [planningSegments, places]);
  const dayIndex = useMemo(() => placeDayIndex(places, planningSegments), [places, planningSegments]);
  const focusedPlaceIds = useMemo(() => {
    if (focusDay == null || typeof focusDay !== 'number') return null;
    return new Set([...dayIndex].filter(([, info]) => info.tripDayOffset === focusDay).map(([id]) => id));
  }, [dayIndex, focusDay]);
  const locatedPlaces = useMemo(() => places.filter(isPlaced), [places]);

  // Crear el mapa.
  useEffect(() => {
    if (!nodeRef.current) return undefined;
    registerOfflineMapProtocols(maplibregl);
    const map = new maplibregl.Map({
      container: nodeRef.current,
      style: atlasOfflineStyle(),
      center: [config.map.initialCenter[1], config.map.initialCenter[0]],
      zoom: config.map.initialZoom,
      maxZoom: 19,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: { compact: true },
    });
    map.touchZoomRotate?.disableRotation?.();
    mapRef.current = map;
    // Lugares y trazos en cuanto el estilo está listo, sin esperar teselas:
    // con la señal perdida a medias las peticiones se quedan colgadas y el
    // evento `load` de MapLibre no llega nunca.
    let layersAdded = false;
    const addLayersOnce = () => {
      if (layersAdded) return;
      layersAdded = true;
      // Atribución: solo la «i» hasta que se toque.
      wrapRef.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
      addAtlasLayers(map);
      setReady(true);
    };
    // `style.load` llega al leer el estilo; `isStyleLoaded()` espera teselas.
    map.on('style.load', addLayersOnce);
    map.on('load', () => {
      addLayersOnce();
      wrapRef.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    });
    let observer = null;
    if (typeof ResizeObserver !== 'undefined' && wrapRef.current) {
      observer = new ResizeObserver(() => map.resize());
      observer.observe(wrapRef.current);
    }
    return () => {
      observer?.disconnect();
      removeMarkers(cityMarkersRef);
      removeMarkers(placeMarkersRef);
      removeMarkers(badgeMarkersRef);
      popupRef.current?.remove();
      userMarkerRef.current?.marker.remove();
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, []);

  // Itinerario: ciudades numeradas y trazo punteado entre ellas.
  useEffect(() => {
    const map = mapRef.current;
    removeMarkers(cityMarkersRef);
    if (!map || !ready) return;
    if (placesActive) {
      map.getSource('atlas-itinerary')?.setData(EMPTY);
      return;
    }
    const { routeFeatures, cityFeatures, routeCities } = buildMapFeatureData({
      segments,
      places: [],
      routeConnections: [],
      viewMode: 'segments',
      colorForIndex,
    });
    map.getSource('atlas-itinerary')?.setData({
      type: 'FeatureCollection',
      features: routeFeatures
        .map((feature) => line(lngLatPath(feature.geometry?.coordinates), {}))
        .filter((feature) => feature.geometry.coordinates.length >= 2),
    });
    const bounds = new maplibregl.LngLatBounds();
    cityFeatures.forEach((feature) => {
      const [lng, lat] = (feature.geometry?.coordinates || []).map(Number);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      const visits = (Array.isArray(feature.properties?.visits) ? feature.properties.visits : [])
        .map((visit) => ({ sequence: Number(visit?.sequence) || null, color: visit?.color || null }))
        .filter((visit) => visit.sequence != null);
      const origin = feature.properties?.role === 'origin';
      const finish = Boolean(feature.properties?.isFinish);
      if (!origin && !finish && !visits.length) return;
      const content = itineraryCityContent(
        { name: feature.properties?.name || t('city') },
        visits[0]?.color || feature.properties?.color || colorForIndex(0),
        t,
        { origin, visits, finish }
      );
      const marker = new maplibregl.Marker({ element: markerHost(content), anchor: 'bottom' })
        .setLngLat([lng, lat])
        .addTo(map);
      cityMarkersRef.current.push(marker);
      bounds.extend([lng, lat]);
    });

    const viewportKey = routeCities.map(cityKey).sort().join('|');
    const first = lastViewportKeyRef.current === null;
    lastViewportKeyRef.current = viewportKey;
    if (first && routeCities.length === 1) {
      map.jumpTo({ center: [routeCities[0].lon, routeCities[0].lat], zoom: 10 });
    } else if (first && !bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 84, duration: 0, maxZoom: 12 });
    }
  }, [placesActive, ready, segments, t]);

  // Mis rutas: paradas numeradas.
  useEffect(() => {
    const map = mapRef.current;
    removeMarkers(placeMarkersRef);
    if (!map || !ready || !placesActive) return undefined;
    const labelled = [];
    locatedPlaces.forEach((place) => {
      const inFocus = !focusedPlaceIds || focusedPlaceIds.has(place.id);
      if (!inFocus && !showOtherDays) return;
      const selected = inFocus && selectedPlaceId === place.id;
      const number = dayIndex.get(place.id)?.number || 0;
      const content = numberedPlaceMarker({
        number,
        color: stopColor(number) || placeColor(place, planningSegmentById, placeColors),
        selected,
        muted: !inFocus,
        label: placeLabel(place, t),
        name: capitalizeFirst(placeLabel(place, t), intlLocale),
      });
      labelled.push({ content, rank: selected ? -1 : number || 999 });
      const host = markerHost(content);
      host.style.zIndex = selected ? '30' : inFocus ? '10' : '1';
      const marker = new maplibregl.Marker({ element: host, anchor: 'bottom' })
        .setLngLat([place.lon, place.lat])
        .addTo(map);
      content.addEventListener('click', (event) => {
        event.stopPropagation();
        onSelectPlace?.(place.id);
        popupRef.current?.remove();
        popupRef.current = new maplibregl.Popup({ closeButton: false, offset: 30, maxWidth: '280px' })
          .setLngLat([place.lon, place.lat])
          .setDOMContent(savedPlacePopup(place, t))
          .addTo(map);
      });
      placeMarkersRef.current.push(marker);
    });
    const contents = labelled.sort((a, b) => a.rank - b.rank).map((entry) => entry.content);
    const declutter = () => declutterPlaceLabels(contents);
    const frame = requestAnimationFrame(declutter);
    map.on('moveend', declutter);
    return () => {
      cancelAnimationFrame(frame);
      map.off('moveend', declutter);
      removeMarkers(placeMarkersRef);
    };
  }, [dayIndex, focusedPlaceIds, intlLocale, locatedPlaces, onSelectPlace, placeColors, placesActive, planningSegmentById, ready, selectedPlaceId, showOtherDays, t]);

  // Mis rutas: rutas guardadas, arcos pendientes, estaciones y distintivos de línea.
  useEffect(() => {
    const map = mapRef.current;
    removeMarkers(badgeMarkersRef);
    if (!map || !ready) return;
    if (!placesActive) {
      ['atlas-routes', 'atlas-pending', 'atlas-stations'].forEach((id) => map.getSource(id)?.setData(EMPTY));
      return;
    }
    const inFocus = (id) => !focusedPlaceIds || focusedPlaceIds.has(id);
    const routes = [];
    const stations = [];
    const drawn = new Set();
    routeConnections
      .filter((route) => route.visible !== false && inFocus(route.fromPlaceId) && inFocus(route.toPlaceId))
      .map(withLiveGeometry)
      .filter((route) => route?.geometry)
      .forEach((route) => {
        drawn.add(`${route.fromPlaceId}>${route.toPlaceId}`);
        routeDrawSegments(route, geometryPaths).forEach((segment) => {
          const coordinates = lngLatPath(segment.coordinates);
          if (coordinates.length < 2) return;
          const kind = segment.kind || 'drive';
          const color = kind === 'transit'
            ? segment.color || MY_ROUTE_COLORS.transit
            : kind === 'drive' ? MY_ROUTE_COLORS.drive : MY_ROUTE_COLORS.walk;
          routes.push(line(coordinates, { kind, color }));
          if (kind !== 'transit') return;
          const located = { ...segment, geometry: { type: 'LineString', coordinates: segment.coordinates } };
          const offsets = [0, ...transitStopOffsets(located).filter((value) => value > 0 && value < 1), 1];
          offsets.forEach((offset) => stations.push(point(pointAlong(coordinates, offset), { color })));
          if (segment.label || segment.icon) {
            const middle = middlePoint(coordinates);
            const badge = new maplibregl.Marker({
              element: markerHost(transitBadgeElement(segment.label, segment.color, segment)),
              anchor: 'bottom',
            }).setLngLat(middle).addTo(map);
            badgeMarkersRef.current.push(badge);
          }
        });
      });

    const pending = [];
    if (focusedPlaceIds) {
      const ordered = [...dayIndex]
        .filter(([id]) => focusedPlaceIds.has(id))
        .sort((left, right) => left[1].number - right[1].number)
        .map(([id]) => locatedPlaces.find((place) => place.id === id))
        .filter(Boolean);
      for (let index = 1; index < ordered.length; index += 1) {
        const from = ordered[index - 1];
        const to = ordered[index];
        if (drawn.has(`${from.id}>${to.id}`)) continue;
        const arc = arcPath({ lat: from.lat, lng: from.lon }, { lat: to.lat, lng: to.lon });
        pending.push(line(arc.map((entry) => [entry.lng, entry.lat]), {}));
      }
    }
    map.getSource('atlas-routes')?.setData({ type: 'FeatureCollection', features: routes });
    map.getSource('atlas-pending')?.setData({ type: 'FeatureCollection', features: pending });
    map.getSource('atlas-stations')?.setData({ type: 'FeatureCollection', features: stations });
  }, [dayIndex, focusedPlaceIds, liveRoutesVersion, locatedPlaces, placesActive, ready, routeConnections, transitStopsVersion]);

  // Al abrir un día se encuadran sus lugares; después la cámara es del usuario.
  useEffect(() => {
    const map = mapRef.current;
    if (!placesActive) {
      lastFocusedDayRef.current = undefined;
      return;
    }
    if (!map || !ready || typeof focusDay !== 'number' || lastFocusedDayRef.current === focusDay) return;
    const targets = locatedPlaces.filter((place) => !focusedPlaceIds || focusedPlaceIds.has(place.id));
    if (!targets.length) return;
    lastFocusedDayRef.current = focusDay;
    if (targets.length === 1) {
      map.easeTo({ center: [targets[0].lon, targets[0].lat], zoom: Math.max(map.getZoom(), 15) });
      return;
    }
    const bounds = new maplibregl.LngLatBounds();
    targets.forEach((place) => bounds.extend([place.lon, place.lat]));
    map.fitBounds(bounds, { padding: { top: 90, right: 70, bottom: 90, left: 60 }, maxZoom: 16 });
  }, [focusDay, focusedPlaceIds, locatedPlaces, placesActive, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !placesActive || !selectedPlaceId) return;
    const place = locatedPlaces.find((candidate) => candidate.id === selectedPlaceId);
    if (!place) return;
    if (!map.getBounds().contains([place.lon, place.lat])) map.panTo([place.lon, place.lat]);
  }, [locatedPlaces, placesActive, ready, selectedPlaceId]);

  // Punto azul con el cono de orientación.
  useEffect(() => {
    const map = mapRef.current;
    const position = userLocation.position;
    if (!map || !ready) return undefined;
    if (!position) {
      userMarkerRef.current?.marker.remove();
      userMarkerRef.current = null;
      return undefined;
    }
    let current = userMarkerRef.current;
    if (!current) {
      const content = userLocationElement();
      const marker = new maplibregl.Marker({ element: markerHost(content), anchor: 'center' });
      marker.getElement().style.zIndex = '40';
      current = { marker, content };
      userMarkerRef.current = current;
    }
    current.marker.setLngLat([position.lng, position.lat]).addTo(map);
    const refresh = () => updateUserLocationElement(current.content, {
      heading: userLocation.heading,
      accuracyPx: position.accuracy / metersPerPixel(position.lat, map.getZoom(), 512),
      mapBearing: map.getBearing(),
    });
    refresh();
    map.on('zoom', refresh);
    return () => map.off('zoom', refresh);
  }, [ready, userLocation.heading, userLocation.position]);

  useEffect(() => {
    if (!layersOpen) return undefined;
    const close = (event) => {
      if (!event.target?.closest?.('[data-map-layers]')) setLayersOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [layersOpen]);

  const centerOnUser = (position) => {
    const map = mapRef.current;
    if (!map || !position) return;
    map.easeTo({ center: [position.lng, position.lat], zoom: Math.max(map.getZoom(), 15.5) });
  };

  return (
    <div className="geo-map-wrap offline-map-wrap" ref={wrapRef} data-offline-map>
      <div className="geo-map offline-map" ref={nodeRef} />
      {ready && <UserLocationButton onCenter={centerOnUser} placesView={placesActive} t={t} />}
      {placesActive && ready && (
        <div className="map-layers-capsule" data-map-layers>
          {layersOpen && (
            <div role="dialog" aria-label={t('mapLayers')} className="map-layers-capsule__menu offline-map-layers">
              <div className="offline-map-layers__title">{t('mapLayers')}</div>
              <label className="offline-map-layers__row">
                <span>{t('mapLayerOtherDays')}</span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={showOtherDays}
                  onChange={() => setShowOtherDays((value) => !value)}
                />
              </label>
            </div>
          )}
          <button
            type="button"
            className="offline-map-layers__button"
            aria-expanded={layersOpen}
            aria-haspopup="dialog"
            aria-label={t('mapLayers')}
            title={t('mapLayers')}
            onClick={() => setLayersOpen((value) => !value)}
          >
            <IconStack2 size={18} stroke={1.8} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
