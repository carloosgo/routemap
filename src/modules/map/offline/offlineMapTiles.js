/* global Response */
import { useSyncExternalStore } from 'react';

/**
 * Mapa sin conexión: teselas vectoriales de OpenFreeMap (datos de
 * OpenStreetMap, esquema OpenMapTiles) guardadas en el teléfono por ciudad.
 *
 * Google Maps no se puede guardar para usarlo sin red, así que sin internet
 * Atlas dibuja sus lugares y rutas sobre este mapa abierto. Las teselas viven
 * en Cache Storage y MapLibre las pide por los protocolos `atlas-tiles://` y
 * `atlas-glyphs://`: primero la copia del teléfono, luego la red.
 *
 * Condiciones de OpenFreeMap para descargas sin conexión: cada descarga la
 * inicia la persona, como mucho 3000 teselas y 50 MB, y 4 peticiones a la vez.
 */

export const OPENFREEMAP_TILEJSON = 'https://tiles.openfreemap.org/planet/latest';
const DEFAULT_TILE_TEMPLATE = 'https://tiles.openfreemap.org/planet/latest/{z}/{x}/{y}.pbf';
const GLYPHS_TEMPLATE = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
export const OFFLINE_MAP_ATTRIBUTION = '<a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>';

export const TILE_CACHE = 'atlas-map-tiles-v1';
const GLYPH_CACHE = 'atlas-map-glyphs-v1';
const CACHE_KEY_BASE = 'https://atlas-offline-map.invalid';
const TEMPLATE_KEY = 'atlas:offline-map:template';
const ZONES_KEY = 'atlas:offline-map:zones:v1';

export const MAX_ZOOM = 14;
export const MAX_TILES_PER_DOWNLOAD = 3000;
export const MAX_BYTES_PER_DOWNLOAD = 48 * 1024 * 1024;
const PARALLEL_REQUESTS = 4;
export const MAP_FONTS = Object.freeze(['Noto Sans Regular', 'Noto Sans Bold']);
// Latín básico y extendido, más puntuación general: nombres de calles y lugares
// en Europa y América.
const GLYPH_RANGES = Object.freeze(['0-255', '256-511', '8192-8447']);

/* ---------- Matemática de teselas ---------- */

export function lonToTileX(lon, zoom) {
  const n = 2 ** zoom;
  return Math.min(n - 1, Math.max(0, Math.floor(((Number(lon) + 180) / 360) * n)));
}

export function latToTileY(lat, zoom) {
  const n = 2 ** zoom;
  const clamped = Math.max(-85.0511, Math.min(85.0511, Number(lat)));
  const rad = (clamped * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
  return Math.min(n - 1, Math.max(0, Math.floor(y)));
}

/** Caja { west, south, east, north } que cubre un círculo de `km` alrededor del punto. */
export function boxAround(lat, lon, km) {
  const dLat = km / 110.574;
  const dLon = km / (111.32 * Math.max(0.05, Math.cos((Number(lat) * Math.PI) / 180)));
  return { west: lon - dLon, south: lat - dLat, east: lon + dLon, north: lat + dLat };
}

export function padBox(box, km) {
  const midLat = (box.south + box.north) / 2;
  const dLat = km / 110.574;
  const dLon = km / (111.32 * Math.max(0.05, Math.cos((midLat * Math.PI) / 180)));
  return { west: box.west - dLon, south: box.south - dLat, east: box.east + dLon, north: box.north + dLat };
}

export function boxOfPoints(points) {
  const valid = (points || []).filter((point) => Number.isFinite(point?.lat) && Number.isFinite(point?.lon));
  if (!valid.length) return null;
  return {
    west: Math.min(...valid.map((point) => point.lon)),
    south: Math.min(...valid.map((point) => point.lat)),
    east: Math.max(...valid.map((point) => point.lon)),
    north: Math.max(...valid.map((point) => point.lat)),
  };
}

export function tilesInBox(box, zoom) {
  const xMin = lonToTileX(box.west, zoom);
  const xMax = lonToTileX(box.east, zoom);
  const yMin = latToTileY(box.north, zoom);
  const yMax = latToTileY(box.south, zoom);
  const tiles = [];
  for (let x = xMin; x <= xMax; x += 1) {
    for (let y = yMin; y <= yMax; y += 1) tiles.push([zoom, x, y]);
  }
  return tiles;
}

export function countTilesInBox(box, zoom) {
  return (lonToTileX(box.east, zoom) - lonToTileX(box.west, zoom) + 1)
    * (latToTileY(box.south, zoom) - latToTileY(box.north, zoom) + 1);
}

export function distanceKmBetween(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/* ---------- Zonas del viaje (una por ciudad) ---------- */

function located(value) {
  const lat = Number(value?.lat);
  const lon = Number(value?.lon);
  return Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0)
    ? { lat, lon }
    : null;
}

export function zoneKey(city) {
  const point = located(city);
  if (!point) return '';
  return `${point.lat.toFixed(3)},${point.lon.toFixed(3)}`;
}

const NEAREST_CITY_KM = 90;

/**
 * Una zona por ciudad del itinerario (origen incluido), con los lugares
 * guardados que quedan cerca de ella. El orden es el del viaje.
 */
export function offlineZonesForTrip(trip) {
  const zones = [];
  const byKey = new Map();
  const cities = [trip?.origin, ...(trip?.segments || []).map((segment) => segment?.destination)];
  cities.forEach((city) => {
    const point = located(city);
    const key = zoneKey(city);
    if (!point || byKey.has(key)) return;
    const zone = {
      key,
      name: String(city?.name || city?.displayName || '').trim(),
      countryCode: String(city?.countryCode || '').trim().toUpperCase(),
      lat: point.lat,
      lon: point.lon,
      places: [],
    };
    byKey.set(key, zone);
    zones.push(zone);
  });
  (trip?.places || []).forEach((place) => {
    const point = located(place);
    if (!point || !zones.length) return;
    let best = null;
    let bestKm = Infinity;
    zones.forEach((zone) => {
      const km = distanceKmBetween(zone, point);
      if (km < bestKm) {
        best = zone;
        bestKm = km;
      }
    });
    if (best && bestKm <= NEAREST_CITY_KM) best.places.push(point);
  });
  return zones;
}

/**
 * Teselas de una ciudad, de menor a mayor zoom (si una descarga se corta,
 * quedan las de vista general):
 * - z0–9 alrededor de la ciudad (región),
 * - z10–12 a 15 km (área metropolitana),
 * - z13–14 la ciudad (5 km) y todos sus lugares guardados con 1.5 km de margen.
 * El máximo de OpenFreeMap es z14; más cerca MapLibre amplía esas mismas.
 */
export function zoneTiles(zone, { maxTiles = MAX_TILES_PER_DOWNLOAD } = {}) {
  const center = located(zone);
  if (!center) return [];
  const detailBox = (cityKm, placesPadKm) => {
    const around = boxAround(center.lat, center.lon, cityKm);
    const placesBox = boxOfPoints(zone.places || []);
    if (!placesBox) return around;
    const padded = padBox(placesBox, placesPadKm);
    return {
      west: Math.min(around.west, padded.west),
      south: Math.min(around.south, padded.south),
      east: Math.max(around.east, padded.east),
      north: Math.max(around.north, padded.north),
    };
  };
  const plan = (detail) => {
    const tiles = [];
    for (let z = 0; z <= 6; z += 1) tiles.push(...tilesInBox(boxAround(center.lat, center.lon, 150), z));
    for (let z = 7; z <= 9; z += 1) tiles.push(...tilesInBox(boxAround(center.lat, center.lon, 50), z));
    for (let z = 10; z <= 12; z += 1) tiles.push(...tilesInBox(boxAround(center.lat, center.lon, 15), z));
    for (let z = 13; z <= MAX_ZOOM; z += 1) tiles.push(...tilesInBox(detail, z));
    const seen = new Set();
    return tiles.filter((tile) => {
      const key = tile.join('/');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  // Si la ciudad y sus lugares no caben en una descarga, se achica el detalle
  // (se cuenta antes de generar la lista).
  const budget = maxTiles - 400;
  const candidates = [
    detailBox(5, 1.5),
    detailBox(3, 0.8),
    boxAround(center.lat, center.lon, 5),
    boxAround(center.lat, center.lon, 2.5),
  ];
  const detail = candidates.find((box) => countTilesInBox(box, 13) + countTilesInBox(box, MAX_ZOOM) <= budget)
    || candidates.at(-1);
  return plan(detail).slice(0, maxTiles);
}

/* ---------- Almacenamiento ---------- */

function storage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function cachesApi() {
  return typeof globalThis.caches?.open === 'function' ? globalThis.caches : null;
}

export function tileCacheKey(z, x, y) {
  return `${CACHE_KEY_BASE}/tiles/${z}/${x}/${y}.pbf`;
}

function glyphCacheKey(fontstack, range) {
  return `${CACHE_KEY_BASE}/fonts/${encodeURIComponent(fontstack)}/${range}.pbf`;
}

export function tileUrlTemplate() {
  return storage()?.getItem(TEMPLATE_KEY) || DEFAULT_TILE_TEMPLATE;
}

function tileUrl(template, z, x, y) {
  return template.replace('{z}', z).replace('{x}', x).replace('{y}', y);
}

function withTimeout(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}

/** Plantilla de teselas de la versión publicada hoy (con red); si no, la guardada. */
export async function refreshTileTemplate(fetchImpl = globalThis.fetch) {
  if (globalThis.navigator?.onLine === false) return tileUrlTemplate();
  const timer = withTimeout(6000);
  try {
    const response = await fetchImpl(OPENFREEMAP_TILEJSON, { signal: timer.signal });
    if (!response.ok) return tileUrlTemplate();
    const tileJson = await response.json();
    const template = Array.isArray(tileJson?.tiles) ? tileJson.tiles[0] : '';
    if (typeof template === 'string' && template.startsWith('https://') && template.includes('{z}')) {
      storage()?.setItem(TEMPLATE_KEY, template);
      return template;
    }
  } catch {
    // Sin red: se queda la plantilla guardada.
  } finally {
    timer.done();
  }
  return tileUrlTemplate();
}

async function cachedArrayBuffer(cacheName, key) {
  const api = cachesApi();
  if (!api) return null;
  try {
    const cache = await api.open(cacheName);
    const hit = await cache.match(key);
    return hit ? hit.arrayBuffer() : null;
  } catch {
    return null;
  }
}

const NETWORK_TIMEOUT_MS = 6000;

/** fetch que se rinde a los 6 s (señal débil: la petición puede no terminar nunca). */
function fetchWithTimeout(url, signal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
  const forward = () => controller.abort();
  signal?.addEventListener?.('abort', forward);
  return fetch(url, { signal: controller.signal, mode: 'cors', credentials: 'omit' })
    .finally(() => {
      clearTimeout(timer);
      signal?.removeEventListener?.('abort', forward);
    });
}

async function fetchAndStore(cacheName, key, url, signal) {
  const response = await fetchWithTimeout(url, signal);
  if (!response.ok) {
    // 204/404: tesela vacía (mar abierto, por ejemplo).
    if (response.status === 404 || response.status === 204) return new ArrayBuffer(0);
    throw new Error(`HTTP ${response.status}`);
  }
  const data = await response.arrayBuffer();
  const api = cachesApi();
  if (api) {
    try {
      const cache = await api.open(cacheName);
      await cache.put(key, new Response(data.slice(0), { headers: { 'Content-Type': 'application/x-protobuf' } }));
    } catch {
      // Sin espacio: se muestra igual, solo no queda guardada.
    }
  }
  return data;
}

/* ---------- Protocolos para MapLibre ---------- */

function parseTileProtocolUrl(url) {
  const match = /^atlas-tiles:\/\/(\d+)\/(\d+)\/(\d+)/.exec(String(url));
  return match ? match.slice(1).map(Number) : null;
}

function parseGlyphProtocolUrl(url) {
  const match = /^atlas-glyphs:\/\/([^/]+)\/(\d+-\d+)/.exec(String(url));
  return match ? [decodeURIComponent(match[1]), match[2]] : null;
}

export async function loadTile(url, abortController) {
  const parsed = parseTileProtocolUrl(url);
  if (!parsed) return { data: new ArrayBuffer(0) };
  const [z, x, y] = parsed;
  const key = tileCacheKey(z, x, y);
  const cached = await cachedArrayBuffer(TILE_CACHE, key);
  if (cached) return { data: cached };
  if (globalThis.navigator?.onLine === false) return { data: new ArrayBuffer(0) };
  try {
    return { data: await fetchAndStore(TILE_CACHE, key, tileUrl(tileUrlTemplate(), z, x, y), abortController?.signal) };
  } catch (error) {
    if (abortController?.signal?.aborted) throw error;
    // Sin red ni copia: zona en blanco, sin errores en pantalla.
    return { data: new ArrayBuffer(0) };
  }
}

export async function loadGlyphs(url, abortController) {
  const parsed = parseGlyphProtocolUrl(url);
  if (!parsed) return { data: new ArrayBuffer(0) };
  const [fontstack, range] = parsed;
  // MapLibre pide la lista de fuentes junta; OpenFreeMap sirve una a la vez.
  const font = fontstack.split(',')[0].trim();
  const key = glyphCacheKey(font, range);
  const cached = await cachedArrayBuffer(GLYPH_CACHE, key);
  if (cached) return { data: cached };
  if (globalThis.navigator?.onLine === false) return { data: new ArrayBuffer(0) };
  try {
    const remote = GLYPHS_TEMPLATE.replace('{fontstack}', encodeURIComponent(font)).replace('{range}', range);
    return { data: await fetchAndStore(GLYPH_CACHE, key, remote, abortController?.signal) };
  } catch (error) {
    if (abortController?.signal?.aborted) throw error;
    return { data: new ArrayBuffer(0) };
  }
}

let protocolsRegistered = false;

export function registerOfflineMapProtocols(maplibre) {
  if (protocolsRegistered || !maplibre?.addProtocol) return;
  protocolsRegistered = true;
  maplibre.addProtocol('atlas-tiles', (params, abortController) => loadTile(params.url, abortController));
  maplibre.addProtocol('atlas-glyphs', (params, abortController) => loadGlyphs(params.url, abortController));
}

/* ---------- Estado de las descargas ---------- */

const listeners = new Set();
let snapshotVersion = 0;
const progress = new Map();

function readZones() {
  try {
    const parsed = JSON.parse(storage()?.getItem(ZONES_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeZone(key, value) {
  const zones = readZones();
  zones[key] = value;
  try {
    storage()?.setItem(ZONES_KEY, JSON.stringify(zones));
  } catch {
    // Sin espacio en localStorage: el mapa sigue en Cache Storage.
  }
}

function emit() {
  snapshotVersion += 1;
  listeners.forEach((listener) => listener());
}

export function subscribeOfflineMap(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useOfflineMapVersion() {
  return useSyncExternalStore(subscribeOfflineMap, () => snapshotVersion, () => snapshotVersion);
}

/**
 * Estado de una zona: `idle` (sin descargar), `downloading`, `ready`,
 * `partial` (se cortó o pasó el límite) o `error`.
 */
export function zoneStatus(key) {
  const running = progress.get(key);
  if (running) return { state: 'downloading', ...running };
  const saved = readZones()[key];
  if (!saved) return { state: 'idle', done: 0, total: 0, bytes: 0 };
  return saved;
}

export function isZoneDownloading(key) {
  return progress.has(key);
}

async function prefetchGlyphs() {
  // De una en una: cuenta dentro del límite de 4 peticiones a la vez.
  for (const font of MAP_FONTS) {
    for (const range of GLYPH_RANGES) {
      await loadGlyphs(`atlas-glyphs://${encodeURIComponent(font)}/${range}`).catch(() => null);
    }
  }
}

/**
 * Descarga el mapa de una ciudad. La inicia la persona (botón en
 * Configuración); salta lo que ya está en el teléfono.
 */
export async function downloadZone(zone, { fetchImpl = globalThis.fetch } = {}) {
  if (!zone?.key || progress.has(zone.key)) return zoneStatus(zone?.key);
  const api = cachesApi();
  if (!api) {
    const failed = { state: 'error', done: 0, total: 0, bytes: 0, reason: 'no-cache-storage', at: new Date().toISOString() };
    writeZone(zone.key, failed);
    emit();
    return failed;
  }
  const tiles = zoneTiles(zone);
  const state = { done: 0, total: tiles.length, bytes: 0, failed: 0 };
  progress.set(zone.key, state);
  emit();

  try {
    await globalThis.navigator?.storage?.persist?.();
  } catch {
    // Safari puede no ofrecerlo; las apps en pantalla de inicio no se purgan igual.
  }

  const template = await refreshTileTemplate(fetchImpl);
  await prefetchGlyphs();
  const cache = await api.open(TILE_CACHE);
  let cursor = 0;
  let stopped = false;

  const worker = async () => {
    while (!stopped && cursor < tiles.length) {
      const [z, x, y] = tiles[cursor];
      cursor += 1;
      const key = tileCacheKey(z, x, y);
      try {
        const hit = await cache.match(key);
        if (hit) {
          state.bytes += Number(hit.headers.get('Content-Length')) || 0;
        } else {
          const response = await fetchImpl(tileUrl(template, z, x, y), { mode: 'cors', credentials: 'omit' });
          if (response.ok) {
            const data = await response.arrayBuffer();
            state.bytes += data.byteLength;
            await cache.put(key, new Response(data, {
              headers: { 'Content-Type': 'application/x-protobuf', 'Content-Length': String(data.byteLength) },
            }));
          } else if (response.status !== 404 && response.status !== 204) {
            state.failed += 1;
          }
        }
      } catch {
        state.failed += 1;
      }
      state.done += 1;
      if (state.bytes > MAX_BYTES_PER_DOWNLOAD) stopped = true;
      emit();
    }
  };

  await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, worker));
  progress.delete(zone.key);
  const complete = !stopped && state.failed === 0 && state.done === tiles.length;
  const result = {
    state: complete ? 'ready' : state.done - state.failed > 0 ? 'partial' : 'error',
    done: state.done - state.failed,
    total: tiles.length,
    bytes: state.bytes,
    at: new Date().toISOString(),
  };
  writeZone(zone.key, result);
  emit();
  return result;
}

export function resetOfflineMapForTests() {
  progress.clear();
  protocolsRegistered = false;
  try { storage()?.removeItem(ZONES_KEY); storage()?.removeItem(TEMPLATE_KEY); } catch { /* sin almacenamiento */ }
  emit();
}
