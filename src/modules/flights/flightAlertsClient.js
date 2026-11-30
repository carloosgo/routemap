import { firebaseCallable } from '../../infrastructure/firebase/callableFunctions.js';

/** Avisos de vuelo: todo pasa por la callable `flightAlerts` (sin Firestore directo). */
async function call(action, data = {}) {
  const result = await firebaseCallable('flightAlerts')({ action, ...data });
  return result?.data || {};
}

function base64UrlToBytes(value) {
  const padded = `${value}${'='.repeat((4 - (value.length % 4)) % 4)}`.replace(/-/g, '+').replace(/_/g, '/');
  const raw = globalThis.atob(padded);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

/** 'unsupported' | 'needs-install' | 'default' | 'granted' | 'denied' */
export function pushSupport() {
  const nav = globalThis.navigator;
  if (!nav?.serviceWorker || !globalThis.PushManager || !globalThis.Notification) {
    // iPhone: Web Push solo existe con Atlas añadido a la pantalla de inicio.
    const ios = /iPhone|iPad|iPod/.test(nav?.userAgent || '');
    return ios ? 'needs-install' : 'unsupported';
  }
  return globalThis.Notification.permission;
}

async function serviceWorkerRegistration() {
  const existing = await globalThis.navigator.serviceWorker.getRegistration();
  return existing || globalThis.navigator.serviceWorker.register('/sw.js');
}

/** Pide permiso (debe llamarse desde un toque) y registra este teléfono. */
export async function enableFlightPush(locale) {
  const permission = await globalThis.Notification.requestPermission();
  if (permission !== 'granted') return permission;
  const registration = await serviceWorkerRegistration();
  await globalThis.navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const { publicKey } = await call('config');
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(publicKey),
    });
  }
  await call('subscribe', { subscription: subscription.toJSON() });
  await call('test', { locale });
  return 'granted';
}

/** Vuelve a mandar la suscripción por si el teléfono la renovó. */
export async function refreshFlightPush() {
  if (pushSupport() !== 'granted') return;
  const registration = await globalThis.navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) await call('subscribe', { subscription: subscription.toJSON() });
}

export const listFlights = () => call('list').then((data) => data.flights || []);
export const addFlight = (ident, date, locale) => call('add', { ident, date, locale }).then((data) => data.flight);
export const removeFlight = (id) => call('remove', { id });
export const sendTestPush = (locale) => call('test', { locale });
