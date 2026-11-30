import test from 'node:test';
import assert from 'node:assert/strict';
import {
  baselineNotified,
  diffFlight,
  flightSnapshot,
  localTime,
  nextCheckAt,
  normalizeFlightDate,
  normalizeFlightIdent,
  pickFlightForDate,
} from './flightStatusModel.js';

const MIN = 60_000;
const HOUR = 60 * MIN;

function aeroFlight(overrides = {}) {
  return {
    fa_flight_id: 'IBE6402-1764000000-schedule-0001',
    ident: 'IBE6402',
    ident_iata: 'IB6402',
    status: 'Scheduled',
    cancelled: false,
    diverted: false,
    origin: { code_iata: 'MAD', city: 'Madrid', timezone: 'Europe/Madrid' },
    destination: { code_iata: 'CDG', city: 'Paris', timezone: 'Europe/Paris' },
    scheduled_out: '2026-12-02T09:35:00Z',
    estimated_out: '2026-12-02T09:35:00Z',
    scheduled_in: '2026-12-02T11:45:00Z',
    estimated_on: '2026-12-02T11:35:00Z',
    gate_origin: null,
    terminal_origin: '4S',
    ...overrides,
  };
}

const departure = Date.parse('2026-12-02T09:35:00Z');

test('normaliza número de vuelo y fecha', () => {
  assert.equal(normalizeFlightIdent(' ib 6402 '), 'IB6402');
  assert.equal(normalizeFlightIdent('AA-100'), 'AA100');
  assert.equal(normalizeFlightIdent('hola'), '');
  assert.equal(normalizeFlightDate('2026-12-02'), '2026-12-02');
  assert.equal(normalizeFlightDate('2026-02-30'), '');
});

test('elige el vuelo por la fecha local del aeropuerto de salida', () => {
  const late = aeroFlight({ fa_flight_id: 'late', scheduled_out: '2026-12-01T23:30:00Z' });
  const next = aeroFlight({ fa_flight_id: 'next', scheduled_out: '2026-12-02T23:30:00Z' });
  // 23:30Z del 1 dic = 00:30 del 2 dic en Madrid.
  assert.equal(pickFlightForDate([late, next], '2026-12-02').fa_flight_id, 'late');
  assert.equal(localTime('2026-12-02T09:35:00Z', 'Europe/Madrid'), '10:35');
});

test('al agregar, lo que ya se sabe no se avisa', () => {
  const snapshot = flightSnapshot(aeroFlight({ gate_origin: 'B12' }));
  const notified = baselineNotified(snapshot, departure - 2 * HOUR);
  const { messages } = diffFlight({ snapshot, notified, now: departure - 2 * HOUR });
  assert.deepEqual(messages, []);
});

test('avisa puerta asignada, cambio de puerta y retraso', () => {
  const now = departure - 2 * HOUR;
  let notified = baselineNotified(flightSnapshot(aeroFlight()), now);

  let result = diffFlight({ snapshot: flightSnapshot(aeroFlight({ gate_origin: 'B12' })), notified, now });
  assert.deepEqual(result.messages.map((m) => m.kind), ['gate']);
  assert.match(result.messages[0].body, /Puerta B12 · Terminal 4S · sale 10:35/);
  notified = result.notified;

  result = diffFlight({
    snapshot: flightSnapshot(aeroFlight({ gate_origin: 'B32', estimated_out: '2026-12-02T10:20:00Z' })),
    notified,
    now,
  });
  assert.deepEqual(result.messages.map((m) => m.kind), ['gate', 'delay']);
  assert.match(result.messages[0].body, /Cambio de puerta: B32 \(antes B12\)/);
  assert.match(result.messages[1].body, /Retrasado 45 min\. Nueva salida 11:20/);
  notified = result.notified;

  // Un minuto más de retraso no vuelve a avisar.
  result = diffFlight({
    snapshot: flightSnapshot(aeroFlight({ gate_origin: 'B32', estimated_out: '2026-12-02T10:25:00Z' })),
    notified,
    now,
  });
  assert.deepEqual(result.messages, []);
});

test('recordatorio 24 h, embarque, despegue y aterrizaje se avisan una vez', () => {
  let notified = baselineNotified(flightSnapshot(aeroFlight()), departure - 30 * HOUR);
  let result = diffFlight({ snapshot: flightSnapshot(aeroFlight()), notified, now: departure - 23 * HOUR });
  assert.deepEqual(result.messages.map((m) => m.kind), ['reminder']);
  notified = result.notified;

  result = diffFlight({ snapshot: flightSnapshot(aeroFlight({ gate_origin: 'B12' })), notified, now: departure - 35 * MIN });
  assert.deepEqual(result.messages.map((m) => m.kind), ['gate', 'boarding']);
  notified = result.notified;

  const off = aeroFlight({ gate_origin: 'B12', actual_out: '2026-12-02T09:40:00Z', actual_off: '2026-12-02T09:52:00Z' });
  result = diffFlight({ snapshot: flightSnapshot(off), notified, now: departure + 20 * MIN });
  assert.deepEqual(result.messages.map((m) => m.kind), ['departed']);
  assert.match(result.messages[0].body, /Despegó a las 10:52\. Llegada estimada 12:35 a Paris/);
  notified = result.notified;

  const on = { ...off, actual_on: '2026-12-02T11:30:00Z', gate_destination: 'K40' };
  result = diffFlight({ snapshot: flightSnapshot(on), notified, now: departure + 2 * HOUR });
  assert.deepEqual(result.messages.map((m) => m.kind), ['landed']);
  assert.match(result.messages[0].body, /Aterrizó en Paris a las 12:30\. Puerta K40\./);
  notified = result.notified;

  result = diffFlight({ snapshot: flightSnapshot({ ...on, baggage_claim: '5' }), notified, now: departure + 2 * HOUR });
  assert.deepEqual(result.messages.map((m) => m.kind), ['baggage']);
});

test('cancelación se avisa una vez y deja de consultar', () => {
  const snapshot = flightSnapshot(aeroFlight({ cancelled: true }));
  const notified = baselineNotified(flightSnapshot(aeroFlight()), departure - 5 * HOUR);
  const result = diffFlight({ snapshot, notified, now: departure - 5 * HOUR, locale: 'en' });
  assert.deepEqual(result.messages.map((m) => m.kind), ['cancelled']);
  assert.match(result.messages[0].body, /Flight cancelled/);
  assert.deepEqual(diffFlight({ snapshot, notified: result.notified, now: departure }).messages, []);
  assert.equal(nextCheckAt(snapshot, departure), null);
});

test('consulta poco cuando falta mucho y seguido cerca de la salida', () => {
  const snapshot = flightSnapshot(aeroFlight());
  assert.equal(nextCheckAt(snapshot, departure - 5 * 24 * HOUR), departure - 5 * 24 * HOUR + 12 * HOUR);
  assert.equal(nextCheckAt(snapshot, departure - 50 * HOUR), departure - 48 * HOUR);
  assert.equal(nextCheckAt(snapshot, departure - 20 * HOUR), departure - 18 * HOUR);
  assert.equal(nextCheckAt(snapshot, departure - 5 * HOUR), departure - 5 * HOUR + 20 * MIN);
  assert.equal(nextCheckAt(snapshot, departure - 1 * HOUR), departure - 1 * HOUR + 5 * MIN);
  const arrived = flightSnapshot(aeroFlight({ actual_off: '2026-12-02T09:50:00Z', actual_on: '2026-12-02T11:30:00Z', actual_in: '2026-12-02T11:38:00Z' }));
  assert.equal(nextCheckAt(arrived, Date.parse('2026-12-02T12:30:00Z')), null);
});
