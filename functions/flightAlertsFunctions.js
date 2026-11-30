/* global AbortSignal */
import { createHash } from 'node:crypto';
import { Timestamp } from 'firebase-admin/firestore';
import { defineSecret } from 'firebase-functions/params';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { error as logError, info as logInfo } from 'firebase-functions/logger';
import webpush from 'web-push';
import { callableOptions, enforceQuota, requireAuthenticated } from './callablePolicy.js';
import { QUOTAS, db } from './geoapifyRuntime.js';
import {
  baselineNotified,
  diffFlight,
  flightSnapshot,
  flightTitle,
  nextCheckAt,
  normalizeFlightDate,
  normalizeFlightIdent,
  pickFlightForDate,
  searchWindow,
} from './flightStatusModel.js';

/*
 * Avisos de vuelo (uso personal):
 * - `flightAlerts` (callable): activar avisos en este teléfono, agregar/quitar
 *   vuelos y mandar un aviso de prueba.
 * - `flightAlertsPoll` (cada 5 min): consulta FlightAware AeroAPI solo para los
 *   vuelos que toca revisar y manda Web Push estándar (VAPID) al teléfono.
 * Colecciones solo de servidor (las reglas cierran todo lo demás):
 *   flightWatches/{id}, flightPushSubscriptions/{sha256(endpoint)}.
 */

export const AEROAPI_KEY = defineSecret('AEROAPI_KEY');
export const WEB_PUSH_PUBLIC_KEY = defineSecret('WEB_PUSH_PUBLIC_KEY');
export const WEB_PUSH_PRIVATE_KEY = defineSecret('WEB_PUSH_PRIVATE_KEY');

const AEROAPI_BASE = 'https://aeroapi.flightaware.com/aeroapi';
const WATCHES = 'flightWatches';
const SUBSCRIPTIONS = 'flightPushSubscriptions';
const MAX_WATCHES_PER_USER = 12;
const MAX_SUBSCRIPTIONS_PER_USER = 5;
const PUSH_CONTACT = 'mailto:avisos@atlas.invalid';

function hash(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}

function secretValue(secret, name) {
  const value = String(secret.value() || '').trim();
  if (!value) throw new HttpsError('failed-precondition', `Falta el secreto ${name}.`);
  return value;
}

function configureWebPush() {
  webpush.setVapidDetails(
    PUSH_CONTACT,
    secretValue(WEB_PUSH_PUBLIC_KEY, 'WEB_PUSH_PUBLIC_KEY'),
    secretValue(WEB_PUSH_PRIVATE_KEY, 'WEB_PUSH_PRIVATE_KEY')
  );
}

async function aeroApi(path, params = {}) {
  const url = new URL(`${AEROAPI_BASE}${path}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value != null && value !== '') url.searchParams.set(key, String(value));
  });
  const response = await fetch(url, {
    headers: { 'x-apikey': secretValue(AEROAPI_KEY, 'AEROAPI_KEY'), Accept: 'application/json' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    const error = new Error(`AeroAPI ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function findFlight(ident, date) {
  const { start, end } = searchWindow(date);
  const payload = await aeroApi(`/flights/${encodeURIComponent(ident)}`, { start, end });
  return pickFlightForDate(payload?.flights, date);
}

async function refreshFlight(watch) {
  const id = watch.faFlightId || watch.ident;
  const payload = await aeroApi(`/flights/${encodeURIComponent(id)}`);
  const flights = Array.isArray(payload?.flights) ? payload.flights : [];
  return flights.find((flight) => flight?.fa_flight_id === watch.faFlightId)
    || pickFlightForDate(flights, watch.date);
}

function publicWatch(id, data) {
  return {
    id,
    ident: data.ident,
    date: data.date,
    active: data.active === true,
    snapshot: data.snapshot || null,
    lastCheckedAt: data.lastCheckedAt?.toMillis?.() || null,
  };
}

async function sendToUser(uid, payload) {
  configureWebPush();
  const snapshot = await db.collection(SUBSCRIPTIONS).where('uid', '==', uid).get();
  let sent = 0;
  await Promise.all(snapshot.docs.map(async (doc) => {
    try {
      await webpush.sendNotification(doc.data().subscription, JSON.stringify(payload), { TTL: 6 * 60 * 60, urgency: 'high' });
      sent += 1;
    } catch (error) {
      // 404/410: el teléfono ya no acepta avisos (app borrada o permiso quitado).
      if (error?.statusCode === 404 || error?.statusCode === 410) {
        await doc.ref.delete();
      } else {
        logError('Web push failed.', { statusCode: error?.statusCode || 0 });
      }
    }
  }));
  return sent;
}

function cleanSubscription(value) {
  const endpoint = String(value?.endpoint || '');
  const p256dh = String(value?.keys?.p256dh || '');
  const auth = String(value?.keys?.auth || '');
  if (!/^https:\/\/[^\s]{10,1000}$/.test(endpoint) || !p256dh || !auth || p256dh.length > 200 || auth.length > 100) {
    throw new HttpsError('invalid-argument', 'Suscripción de avisos no válida.');
  }
  return { endpoint, keys: { p256dh, auth } };
}

const ACTIONS = {
  async config() {
    return { publicKey: secretValue(WEB_PUSH_PUBLIC_KEY, 'WEB_PUSH_PUBLIC_KEY') };
  },

  async subscribe(uid, data) {
    const subscription = cleanSubscription(data?.subscription);
    const existing = await db.collection(SUBSCRIPTIONS).where('uid', '==', uid).get();
    const id = hash(subscription.endpoint);
    if (existing.size >= MAX_SUBSCRIPTIONS_PER_USER && !existing.docs.some((doc) => doc.id === id)) {
      // Nos quedamos con los más recientes.
      const oldest = existing.docs.sort((a, b) => (a.data().updatedAt?.toMillis?.() || 0) - (b.data().updatedAt?.toMillis?.() || 0))[0];
      await oldest.ref.delete();
    }
    await db.collection(SUBSCRIPTIONS).doc(id).set({ uid, subscription, updatedAt: Timestamp.now() });
    return { ok: true };
  },

  async unsubscribe(uid, data) {
    const ref = db.collection(SUBSCRIPTIONS).doc(hash(String(data?.endpoint || '')));
    const doc = await ref.get();
    if (doc.exists && doc.data().uid === uid) await ref.delete();
    return { ok: true };
  },

  async list(uid) {
    const snapshot = await db.collection(WATCHES).where('uid', '==', uid).get();
    const flights = snapshot.docs
      .map((doc) => publicWatch(doc.id, doc.data()))
      .sort((a, b) => a.date.localeCompare(b.date) || a.ident.localeCompare(b.ident));
    return { flights };
  },

  async add(uid, data, request) {
    const ident = normalizeFlightIdent(data?.ident);
    const date = normalizeFlightDate(data?.date);
    if (!ident || !date) throw new HttpsError('invalid-argument', 'Revisa el número de vuelo y la fecha.');
    const locale = data?.locale === 'en' ? 'en' : 'es';
    const id = hash(`${uid}:${ident}:${date}`).slice(0, 32);
    const existing = await db.collection(WATCHES).where('uid', '==', uid).get();
    if (existing.size >= MAX_WATCHES_PER_USER && !existing.docs.some((doc) => doc.id === id)) {
      throw new HttpsError('resource-exhausted', 'Ya sigues demasiados vuelos. Quita alguno.');
    }
    await enforceQuota(db, request, QUOTAS.flightAlertsAdd);

    let flight;
    try {
      flight = await findFlight(ident, date);
    } catch (error) {
      logError('AeroAPI lookup failed.', { status: error?.status || 0 });
      throw new HttpsError('unavailable', 'FlightAware no respondió. Inténtalo en un momento.');
    }
    if (!flight) throw new HttpsError('not-found', 'No encontramos ese vuelo en esa fecha.');

    const now = Date.now();
    const snapshot = flightSnapshot(flight);
    const next = nextCheckAt(snapshot, now);
    const doc = {
      uid,
      ident,
      date,
      locale,
      faFlightId: snapshot.faFlightId,
      snapshot,
      notified: baselineNotified(snapshot, now),
      active: next != null,
      nextCheckAt: Timestamp.fromMillis(next ?? now),
      lastCheckedAt: Timestamp.fromMillis(now),
      createdAt: Timestamp.fromMillis(now),
    };
    await db.collection(WATCHES).doc(id).set(doc);
    return { flight: publicWatch(id, doc) };
  },

  async remove(uid, data) {
    const ref = db.collection(WATCHES).doc(String(data?.id || '').slice(0, 64) || '-');
    const doc = await ref.get();
    if (doc.exists && doc.data().uid === uid) await ref.delete();
    return { ok: true };
  },

  async test(uid, data) {
    const locale = data?.locale === 'en' ? 'en' : 'es';
    const sent = await sendToUser(uid, {
      title: '✈ Atlas',
      body: locale === 'en' ? 'Flight alerts are on for this phone.' : 'Los avisos de vuelo están activados en este teléfono.',
      tag: 'atlas-flight-test',
    });
    return { sent };
  },
};

export const flightAlerts = onCall(
  callableOptions({
    secrets: [AEROAPI_KEY, WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY],
    enforceAppCheck: false,
    maxInstances: 3,
  }),
  async (request) => {
    const uid = requireAuthenticated(request);
    const action = String(request.data?.action || '');
    if (!Object.hasOwn(ACTIONS, action)) throw new HttpsError('invalid-argument', 'Acción no válida.');
    try {
      return await ACTIONS[action](uid, request.data, request);
    } catch (error) {
      if (error instanceof HttpsError) throw error;
      logError('flightAlerts failed.', { action, errorName: error?.name || 'Error' });
      throw new HttpsError('internal', 'No fue posible completar la operación.');
    }
  }
);

async function pollWatch(doc, now) {
  const watch = doc.data();
  let flight;
  try {
    flight = await refreshFlight(watch);
  } catch (error) {
    logError('AeroAPI refresh failed.', { status: error?.status || 0 });
    await doc.ref.update({ nextCheckAt: Timestamp.fromMillis(now + 10 * 60_000) });
    return;
  }
  if (!flight) {
    await doc.ref.update({ nextCheckAt: Timestamp.fromMillis(now + 60 * 60_000), lastCheckedAt: Timestamp.fromMillis(now) });
    return;
  }

  const snapshot = flightSnapshot(flight);
  const { messages, notified } = diffFlight({ snapshot, notified: watch.notified || {}, now, locale: watch.locale });
  const next = nextCheckAt(snapshot, now);
  await doc.ref.update({
    snapshot,
    notified,
    faFlightId: snapshot.faFlightId || watch.faFlightId,
    active: next != null,
    nextCheckAt: Timestamp.fromMillis(next ?? now),
    lastCheckedAt: Timestamp.fromMillis(now),
  });

  for (const message of messages) {
    await sendToUser(watch.uid, {
      title: flightTitle(snapshot, watch.ident),
      body: message.body,
      tag: `atlas-flight-${doc.id}-${message.kind}`,
      url: '/',
    });
  }
  if (messages.length) logInfo('flight_alerts_sent', { count: messages.length });
}

export const flightAlertsPoll = onSchedule(
  {
    schedule: 'every 5 minutes',
    region: 'us-central1',
    secrets: [AEROAPI_KEY, WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY],
    memory: '256MiB',
    timeoutSeconds: 120,
    maxInstances: 1,
    retryCount: 0,
  },
  async () => {
    const now = Date.now();
    // Pocos vuelos y de una sola persona: filtramos en memoria y evitamos un índice.
    const snapshot = await db.collection(WATCHES).where('active', '==', true).get();
    const due = snapshot.docs.filter((doc) => (doc.data().nextCheckAt?.toMillis?.() || 0) <= now + 30_000);
    for (const doc of due) {
      await pollWatch(doc, now);
    }
  }
);
