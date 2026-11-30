import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_TILES_PER_DOWNLOAD,
  latToTileY,
  lonToTileX,
  offlineZonesForTrip,
  zoneTiles,
} from '../src/modules/map/offline/offlineMapTiles.js';
import { atlasOfflineStyle } from '../src/modules/map/offline/atlasOfflineStyle.js';
import { headingFromOrientationEvent, metersPerPixel, normalizeHeading } from '../src/modules/map/userLocation.js';
import { missingOfflineRoutes } from '../src/modules/routes/offlineTripRoutesModel.js';

const paris = { name: 'París', countryCode: 'FR', lat: 48.8566, lon: 2.3522 };
const amsterdam = { name: 'Ámsterdam', countryCode: 'NL', lat: 52.3676, lon: 4.9041 };

test('tile math matches the slippy-map scheme', () => {
  assert.equal(lonToTileX(2.3522, 14), 8299);
  assert.equal(latToTileY(48.8566, 14), 5636);
  assert.equal(lonToTileX(-180, 3), 0);
  assert.equal(lonToTileX(180, 3), 7);
});

test('one offline zone per itinerary city, with nearby saved places', () => {
  const trip = {
    origin: paris,
    segments: [{ destination: amsterdam }, { destination: { ...paris } }],
    places: [
      { id: 'louvre', lat: 48.8606, lon: 2.3376 },
      { id: 'versailles', lat: 48.8049, lon: 2.1204 },
      { id: 'rijks', lat: 52.36, lon: 4.8852 },
      { id: 'nowhere', lat: 0, lon: 0 },
    ],
  };
  const zones = offlineZonesForTrip(trip);
  assert.deepEqual(zones.map((zone) => zone.name), ['París', 'Ámsterdam']);
  assert.equal(zones[0].places.length, 2);
  assert.equal(zones[1].places.length, 1);
});

test('a city download stays within the OpenFreeMap offline limits and covers its places', () => {
  const [zone] = offlineZonesForTrip({
    origin: paris,
    segments: [],
    places: [{ id: 'versailles', lat: 48.8049, lon: 2.1204 }, { id: 'disney', lat: 48.8722, lon: 2.7758 }],
  });
  const tiles = zoneTiles(zone);
  assert.ok(tiles.length > 50);
  assert.ok(tiles.length <= MAX_TILES_PER_DOWNLOAD);
  const keys = new Set(tiles.map((tile) => tile.join('/')));
  assert.equal(keys.size, tiles.length, 'no duplicates');
  // Low zooms first, so a cut download keeps the overview.
  assert.deepEqual(tiles[0], [0, 0, 0]);
  assert.ok(tiles.every((tile, index) => index === 0 || tiles[index - 1][0] <= tile[0]));
  // Street-level tiles for a far-away saved place (Disneyland).
  assert.ok(keys.has(`14/${lonToTileX(2.7758, 14)}/${latToTileY(48.8722, 14)}`));
});

test('a huge zone is trimmed to the per-download tile limit', () => {
  const zone = { key: 'x', lat: 40, lon: -3, places: [{ lat: 43, lon: 3 }, { lat: 37, lon: -9 }] };
  assert.ok(zoneTiles(zone).length <= MAX_TILES_PER_DOWNLOAD);
});

test('offline style uses the cached protocols and the OpenMapTiles layers', () => {
  const style = atlasOfflineStyle();
  assert.deepEqual(style.sources.openmaptiles.tiles, ['atlas-tiles://{z}/{x}/{y}']);
  assert.equal(style.glyphs, 'atlas-glyphs://{fontstack}/{range}');
  assert.equal(style.sources.openmaptiles.maxzoom, 14);
  assert.match(style.sources.openmaptiles.attribution, /OpenStreetMap/);
  const ids = new Set(style.layers.map((layer) => layer.id));
  assert.equal(ids.size, style.layers.length);
});

test('compass heading from iPhone and Android orientation events', () => {
  assert.equal(headingFromOrientationEvent({ webkitCompassHeading: 90 }), 90);
  assert.equal(headingFromOrientationEvent({ absolute: true, alpha: 90 }), 270);
  assert.equal(headingFromOrientationEvent({ absolute: false, alpha: 90 }), null);
  assert.equal(normalizeHeading(-30), 330);
  assert.ok(Math.abs(metersPerPixel(0, 0, 256) - 156543.03) < 0.1);
});

test('routes to prepare offline: chosen, located and not yet on the phone', () => {
  const trip = {
    segments: [],
    places: [
      { id: 'a', lat: 48.86, lon: 2.33 },
      { id: 'b', lat: 48.85, lon: 2.35 },
      { id: 'c', lat: 48.84, lon: 2.36 },
      { id: 'd' },
    ],
    routeConnections: [
      { fromPlaceId: 'a', toPlaceId: 'b', mode: 'walk' },
      { fromPlaceId: 'b', toPlaceId: 'c', mode: 'transit' },
      { fromPlaceId: 'c', toPlaceId: 'd', mode: 'walk' },
      { fromPlaceId: 'a', toPlaceId: 'c', mode: 'drive', visible: false },
    ],
  };
  const saved = new Set(['a>b:walk']);
  const pending = missingOfflineRoutes(trip, (from, to, mode) => saved.has(`${from}>${to}:${mode}`));
  assert.deepEqual(pending.map(({ route }) => `${route.fromPlaceId}>${route.toPlaceId}`), ['b>c']);
});

test('network probe: any answer is online; an error or a hang is offline', async () => {
  const { probeNetwork } = await import('../src/modules/map/useMapRenderer.js');
  assert.equal(await probeNetwork(async () => ({ status: 404 })), true);
  assert.equal(await probeNetwork(async () => { throw new TypeError('Load failed'); }), false);
  const hanging = (url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')));
  });
  assert.equal(await probeNetwork(hanging), false);
});
