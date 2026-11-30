import { useSyncExternalStore } from 'react';

/**
 * Ubicación actual: punto azul con el cono hacia donde mira el teléfono.
 * Un solo estado para toda la app (lo usan el mapa de Google y el mapa sin
 * conexión). La brújula en iPhone exige pedir permiso desde un toque, por eso
 * `startUserLocation` se llama directamente en el onClick del botón.
 */

const ENABLED_KEY = 'atlas:location:on';
const listeners = new Set();
let state = Object.freeze({ status: 'off', position: null, heading: null, compass: false });
let watchId = null;
let orientationHandler = null;
let orientationEventName = '';

function storage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function setState(patch) {
  state = Object.freeze({ ...state, ...patch });
  listeners.forEach((listener) => listener());
}

export function getUserLocation() {
  return state;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useUserLocation() {
  return useSyncExternalStore(subscribe, getUserLocation, getUserLocation);
}

function screenAngle() {
  const angle = Number(globalThis.screen?.orientation?.angle ?? globalThis.orientation ?? 0);
  return Number.isFinite(angle) ? angle : 0;
}

export function normalizeHeading(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return ((number % 360) + 360) % 360;
}

/** Rumbo (0 = norte, sentido horario) a partir de un evento de orientación. */
export function headingFromOrientationEvent(event) {
  if (Number.isFinite(event?.webkitCompassHeading)) {
    // iPhone: ya es rumbo respecto al norte, con la pantalla en vertical.
    return normalizeHeading(event.webkitCompassHeading + screenAngle());
  }
  if (event?.absolute && Number.isFinite(event?.alpha)) {
    return normalizeHeading(360 - event.alpha + screenAngle());
  }
  return null;
}

function startCompass() {
  if (orientationHandler || typeof globalThis.addEventListener !== 'function') return;
  orientationHandler = (event) => {
    const heading = headingFromOrientationEvent(event);
    if (heading == null) return;
    // Cambios menores a 2° no redibujan (la brújula tiembla).
    if (state.heading != null && Math.abs(((heading - state.heading + 540) % 360) - 180) < 2) return;
    setState({ heading, compass: true });
  };
  orientationEventName = 'ondeviceorientationabsolute' in globalThis ? 'deviceorientationabsolute' : 'deviceorientation';
  globalThis.addEventListener(orientationEventName, orientationHandler);
}

function stopCompass() {
  if (!orientationHandler) return;
  globalThis.removeEventListener?.(orientationEventName, orientationHandler);
  orientationHandler = null;
}

/** Pide la brújula (iPhone: permiso desde un toque). No espera nada antes. */
function requestCompass() {
  const Orientation = globalThis.DeviceOrientationEvent;
  if (typeof Orientation?.requestPermission === 'function') {
    return Orientation.requestPermission()
      .then((answer) => {
        if (answer === 'granted') startCompass();
      })
      .catch(() => {});
  }
  if (Orientation) startCompass();
  return Promise.resolve();
}

function startWatch() {
  const geolocation = globalThis.navigator?.geolocation;
  if (!geolocation) {
    setState({ status: 'unavailable' });
    return;
  }
  if (watchId != null) return;
  if (state.status !== 'on') setState({ status: 'locating' });
  watchId = geolocation.watchPosition(
    (position) => {
      const { latitude, longitude, accuracy, heading } = position.coords;
      const moving = Number(position.coords.speed) > 1 && Number.isFinite(heading);
      setState({
        status: 'on',
        position: { lat: latitude, lng: longitude, accuracy: Number(accuracy) || 0, at: position.timestamp },
        // Sin brújula, al caminar se usa la dirección del movimiento.
        ...(!state.compass && moving ? { heading: normalizeHeading(heading) } : {}),
      });
    },
    (error) => {
      if (error?.code === 1) {
        stopUserLocation();
        setState({ status: 'denied' });
        return;
      }
      // Sin señal por un momento: se queda el último punto.
      if (!state.position) setState({ status: 'locating' });
    },
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 }
  );
}

/** Llamar desde el toque del botón: enciende GPS y brújula. */
export function startUserLocation() {
  const compass = requestCompass();
  storage()?.setItem(ENABLED_KEY, '1');
  startWatch();
  return compass;
}

export function stopUserLocation() {
  if (watchId != null) globalThis.navigator?.geolocation?.clearWatch?.(watchId);
  watchId = null;
  stopCompass();
  storage()?.removeItem(ENABLED_KEY);
  setState({ status: 'off', position: null, heading: null, compass: false });
}

/**
 * Si la persona ya la había activado, al abrir la app vuelve el punto azul.
 * La brújula en iPhone necesita otro toque del botón.
 */
export function resumeUserLocation() {
  if (storage()?.getItem(ENABLED_KEY) !== '1' || watchId != null) return;
  if (typeof globalThis.DeviceOrientationEvent?.requestPermission !== 'function') startCompass();
  startWatch();
}

/** Metros por píxel de pantalla a una latitud y zoom (`tileSize` 256 Google, 512 MapLibre). */
export function metersPerPixel(lat, zoom, tileSize = 256) {
  return (40075016.686 * Math.cos((Number(lat) * Math.PI) / 180)) / (tileSize * 2 ** Number(zoom));
}

/* ---------- Marcador (DOM) ---------- */

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Punto azul con halo de precisión y cono de orientación. Ancla en su centro. */
export function userLocationElement() {
  const root = document.createElement('div');
  root.className = 'atlas-user-location';
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', 'Tu ubicación');

  const accuracy = document.createElement('span');
  accuracy.className = 'atlas-user-location__accuracy';

  const cone = document.createElementNS(SVG_NS, 'svg');
  cone.setAttribute('class', 'atlas-user-location__cone');
  cone.setAttribute('viewBox', '0 0 100 100');
  cone.setAttribute('aria-hidden', 'true');
  const gradientId = `atlas-cone-${Math.random().toString(36).slice(2, 8)}`;
  cone.innerHTML = `<defs><radialGradient id="${gradientId}" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">`
    + '<stop offset="0.18" stop-color="#1a73e8" stop-opacity="0.55"/>'
    + '<stop offset="1" stop-color="#1a73e8" stop-opacity="0"/></radialGradient></defs>'
    + `<path d="M50 50 L28.4 5.2 A50 50 0 0 1 71.6 5.2 Z" fill="url(#${gradientId})"/>`;

  const dot = document.createElement('span');
  dot.className = 'atlas-user-location__dot';

  root.append(accuracy, cone, dot);
  return root;
}

/**
 * Actualiza el marcador: rumbo del cono (o lo oculta) y radio del halo en
 * píxeles. `mapBearing` es el giro del mapa (0 = norte arriba).
 */
export function updateUserLocationElement(root, { heading = null, accuracyPx = 0, mapBearing = 0 } = {}) {
  if (!root) return;
  const cone = root.querySelector('.atlas-user-location__cone');
  if (cone) {
    if (heading == null) {
      cone.style.display = 'none';
    } else {
      cone.style.display = 'block';
      cone.style.transform = `translate(-50%, -50%) rotate(${normalizeHeading(heading - mapBearing)}deg)`;
    }
  }
  const halo = root.querySelector('.atlas-user-location__accuracy');
  if (halo) {
    const size = Math.max(0, Math.min(400, accuracyPx * 2));
    halo.style.width = `${size}px`;
    halo.style.height = `${size}px`;
    halo.style.display = size > 22 ? 'block' : 'none';
  }
}
