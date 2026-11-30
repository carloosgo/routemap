/**
 * Avisos de vuelo: lógica pura (sin red ni Firestore) para elegir el vuelo,
 * decidir qué avisos mandar y cuándo volver a consultar FlightAware.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const DELAY_THRESHOLD_MINUTES = 15;
export const BOARDING_LEAD_MINUTES = 40;

/** "ib 6402" → "IB6402". Devuelve '' si no parece un número de vuelo. */
export function normalizeFlightIdent(value) {
  const ident = String(value || '').toUpperCase().replace(/[\s-]+/g, '');
  return /^[A-Z0-9]{2,3}[0-9]{1,4}[A-Z]?$/.test(ident) ? ident : '';
}

/** Acepta solo fechas civiles YYYY-MM-DD válidas. */
export function normalizeFlightDate(value) {
  const date = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date ? '' : date;
}

function ms(value) {
  const time = Date.parse(value || '');
  return Number.isFinite(time) ? time : null;
}

/** Fecha local (YYYY-MM-DD) de un instante en una zona IANA. */
export function localDate(iso, timeZone) {
  const time = ms(iso);
  if (time == null) return '';
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(time));
  } catch {
    return new Date(time).toISOString().slice(0, 10);
  }
}

/** Hora local HH:mm de un instante en una zona IANA. */
export function localTime(iso, timeZone) {
  const time = ms(iso);
  if (time == null) return '';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timeZone || 'UTC',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(time));
  } catch {
    return new Date(time).toISOString().slice(11, 16);
  }
}

/** Ventana de búsqueda en FlightAware para un vuelo que sale en `date` (hora local). */
export function searchWindow(date) {
  const start = new Date(`${date}T00:00:00Z`).getTime() - 14 * HOUR;
  const end = new Date(`${date}T00:00:00Z`).getTime() + 38 * HOUR;
  return { start: new Date(start).toISOString(), end: new Date(end).toISOString() };
}

/** De la lista de FlightAware, el vuelo que sale ese día en hora del aeropuerto de origen. */
export function pickFlightForDate(flights, date) {
  const list = Array.isArray(flights) ? flights : [];
  return list.find((flight) => localDate(flight?.scheduled_out || flight?.scheduled_off, flight?.origin?.timezone) === date) || null;
}

function airport(value) {
  return {
    code: String(value?.code_iata || value?.code || '').slice(0, 8),
    city: String(value?.city || '').slice(0, 80),
    timezone: String(value?.timezone || '').slice(0, 64),
  };
}

function text(value, max = 16) {
  return value == null || value === '' ? null : String(value).slice(0, max);
}

/** Solo los campos que usamos, para guardarlos en Firestore y mostrarlos en la app. */
export function flightSnapshot(flight) {
  return {
    faFlightId: String(flight?.fa_flight_id || ''),
    ident: String(flight?.ident_iata || flight?.ident || ''),
    status: String(flight?.status || '').slice(0, 60),
    cancelled: flight?.cancelled === true,
    diverted: flight?.diverted === true,
    origin: airport(flight?.origin),
    destination: airport(flight?.destination),
    scheduledOut: flight?.scheduled_out || null,
    estimatedOut: flight?.estimated_out || null,
    actualOut: flight?.actual_out || null,
    actualOff: flight?.actual_off || null,
    scheduledIn: flight?.scheduled_in || null,
    estimatedOn: flight?.estimated_on || null,
    actualOn: flight?.actual_on || null,
    estimatedIn: flight?.estimated_in || null,
    actualIn: flight?.actual_in || null,
    gateOrigin: text(flight?.gate_origin),
    terminalOrigin: text(flight?.terminal_origin),
    gateDestination: text(flight?.gate_destination),
    terminalDestination: text(flight?.terminal_destination),
    baggageClaim: text(flight?.baggage_claim),
  };
}

export function departureMs(snapshot) {
  return ms(snapshot?.estimatedOut) ?? ms(snapshot?.scheduledOut);
}

export function delayMinutes(snapshot) {
  const scheduled = ms(snapshot?.scheduledOut);
  const estimated = ms(snapshot?.actualOut) ?? ms(snapshot?.estimatedOut);
  if (scheduled == null || estimated == null) return 0;
  return Math.max(0, Math.round((estimated - scheduled) / MINUTE));
}

/** Estado "ya avisado" inicial: lo que ya se ve en la app al agregar el vuelo no se notifica. */
export function baselineNotified(snapshot, now) {
  const departure = departureMs(snapshot);
  return {
    reminder: departure != null && departure - now < 24 * HOUR,
    gateOrigin: snapshot.gateOrigin,
    terminalOrigin: snapshot.terminalOrigin,
    delay: delayMinutes(snapshot) >= DELAY_THRESHOLD_MINUTES ? delayMinutes(snapshot) : 0,
    boarding: departure != null && departure - now < BOARDING_LEAD_MINUTES * MINUTE,
    departed: Boolean(snapshot.actualOff || snapshot.actualOut),
    landed: Boolean(snapshot.actualOn || snapshot.actualIn),
    gateDestination: snapshot.gateDestination,
    baggageClaim: snapshot.baggageClaim,
    cancelled: snapshot.cancelled,
    diverted: snapshot.diverted,
  };
}

const COPY = {
  es: {
    reminder: (s) => `Mañana vuelas: sale ${s.dep} de ${s.from}${s.terminal ? ` (T${s.terminal})` : ''}.`,
    gateNew: (s) => `Puerta ${s.gate}${s.terminal ? ` · Terminal ${s.terminal}` : ''} · sale ${s.dep}`,
    gateChange: (s) => `Cambio de puerta: ${s.gate} (antes ${s.before})${s.terminal ? ` · Terminal ${s.terminal}` : ''}`,
    terminalChange: (s) => `Cambio de terminal: T${s.terminal} (antes T${s.before})`,
    delay: (s) => `Retrasado ${s.minutes} min. Nueva salida ${s.dep}.`,
    delayMore: (s) => `Más retraso: ahora ${s.minutes} min. Nueva salida ${s.dep}.`,
    onTime: (s) => `Vuelve a salir a tiempo: ${s.dep}.`,
    boarding: (s) => `El embarque empieza pronto${s.gate ? ` en la puerta ${s.gate}` : ''}. Sale ${s.dep}.`,
    departed: (s) => `Despegó a las ${s.time}. Llegada estimada ${s.arr} a ${s.to}.`,
    landed: (s) => `Aterrizó en ${s.to} a las ${s.time}.${s.gate ? ` Puerta ${s.gate}.` : ''}${s.baggage ? ` Equipaje: cinta ${s.baggage}.` : ''}`,
    baggage: (s) => `Equipaje en la cinta ${s.baggage}.`,
    cancelled: () => 'Vuelo cancelado. Revisa la app de la aerolínea para reubicarte.',
    diverted: () => 'Vuelo desviado a otro aeropuerto.',
  },
  en: {
    reminder: (s) => `You fly tomorrow: departs ${s.dep} from ${s.from}${s.terminal ? ` (T${s.terminal})` : ''}.`,
    gateNew: (s) => `Gate ${s.gate}${s.terminal ? ` · Terminal ${s.terminal}` : ''} · departs ${s.dep}`,
    gateChange: (s) => `Gate change: ${s.gate} (was ${s.before})${s.terminal ? ` · Terminal ${s.terminal}` : ''}`,
    terminalChange: (s) => `Terminal change: T${s.terminal} (was T${s.before})`,
    delay: (s) => `Delayed ${s.minutes} min. New departure ${s.dep}.`,
    delayMore: (s) => `Further delay: now ${s.minutes} min. New departure ${s.dep}.`,
    onTime: (s) => `Back on time: departs ${s.dep}.`,
    boarding: (s) => `Boarding starts soon${s.gate ? ` at gate ${s.gate}` : ''}. Departs ${s.dep}.`,
    departed: (s) => `Took off at ${s.time}. Estimated arrival ${s.arr} in ${s.to}.`,
    landed: (s) => `Landed in ${s.to} at ${s.time}.${s.gate ? ` Gate ${s.gate}.` : ''}${s.baggage ? ` Baggage: belt ${s.baggage}.` : ''}`,
    baggage: (s) => `Baggage on belt ${s.baggage}.`,
    cancelled: () => 'Flight cancelled. Check your airline app to rebook.',
    diverted: () => 'Flight diverted to another airport.',
  },
};

export function flightTitle(snapshot, fallbackIdent) {
  const route = snapshot.origin?.code && snapshot.destination?.code
    ? ` ${snapshot.origin.code} → ${snapshot.destination.code}`
    : '';
  return `✈ ${snapshot.ident || fallbackIdent}${route}`;
}

/**
 * Compara el vuelo nuevo con lo ya avisado. Devuelve los avisos a mandar y el
 * nuevo estado "avisado".
 */
export function diffFlight({ snapshot, notified, now, locale = 'es' }) {
  const copy = COPY[locale] || COPY.es;
  const next = { ...notified };
  const messages = [];
  const depTz = snapshot.origin?.timezone;
  const arrTz = snapshot.destination?.timezone;
  const departure = departureMs(snapshot);
  const dep = localTime(snapshot.estimatedOut || snapshot.scheduledOut, depTz);
  const push = (kind, body) => messages.push({ kind, body });

  if (snapshot.cancelled) {
    if (!notified.cancelled) push('cancelled', copy.cancelled());
    next.cancelled = true;
    return { messages, notified: next };
  }
  if (snapshot.diverted && !notified.diverted) {
    push('diverted', copy.diverted());
    next.diverted = true;
  }

  const departed = Boolean(snapshot.actualOff || snapshot.actualOut);
  const landed = Boolean(snapshot.actualOn || snapshot.actualIn);

  if (!departed && departure != null) {
    const untilDeparture = departure - now;
    if (!notified.reminder && untilDeparture <= 24 * HOUR && untilDeparture > 3 * HOUR) {
      push('reminder', copy.reminder({ dep, from: snapshot.origin?.code, terminal: snapshot.terminalOrigin }));
    }
    if (untilDeparture <= 24 * HOUR) next.reminder = true;

    if (snapshot.gateOrigin && snapshot.gateOrigin !== notified.gateOrigin) {
      push('gate', notified.gateOrigin
        ? copy.gateChange({ gate: snapshot.gateOrigin, before: notified.gateOrigin, terminal: snapshot.terminalOrigin })
        : copy.gateNew({ gate: snapshot.gateOrigin, terminal: snapshot.terminalOrigin, dep }));
      next.gateOrigin = snapshot.gateOrigin;
      next.terminalOrigin = snapshot.terminalOrigin;
    } else if (snapshot.terminalOrigin && notified.terminalOrigin && snapshot.terminalOrigin !== notified.terminalOrigin) {
      push('terminal', copy.terminalChange({ terminal: snapshot.terminalOrigin, before: notified.terminalOrigin }));
      next.terminalOrigin = snapshot.terminalOrigin;
    } else if (snapshot.terminalOrigin && !notified.terminalOrigin) {
      next.terminalOrigin = snapshot.terminalOrigin;
    }

    const minutes = delayMinutes(snapshot);
    const before = Number(notified.delay) || 0;
    if (minutes >= DELAY_THRESHOLD_MINUTES && minutes - before >= DELAY_THRESHOLD_MINUTES) {
      push('delay', before ? copy.delayMore({ minutes, dep }) : copy.delay({ minutes, dep }));
      next.delay = minutes;
    } else if (before && minutes < DELAY_THRESHOLD_MINUTES) {
      push('delay', copy.onTime({ dep }));
      next.delay = 0;
    }

    if (!notified.boarding && untilDeparture <= BOARDING_LEAD_MINUTES * MINUTE && untilDeparture > -15 * MINUTE) {
      push('boarding', copy.boarding({ gate: snapshot.gateOrigin, dep }));
      next.boarding = true;
    }
  }

  if (departed && !notified.departed && !landed) {
    push('departed', copy.departed({
      time: localTime(snapshot.actualOff || snapshot.actualOut, depTz),
      arr: localTime(snapshot.estimatedOn || snapshot.estimatedIn || snapshot.scheduledIn, arrTz),
      to: snapshot.destination?.city || snapshot.destination?.code,
    }));
  }
  if (departed) {
    next.departed = true;
    next.boarding = true;
    next.reminder = true;
  }

  if (landed && !notified.landed) {
    push('landed', copy.landed({
      to: snapshot.destination?.city || snapshot.destination?.code,
      time: localTime(snapshot.actualOn || snapshot.actualIn, arrTz),
      gate: snapshot.gateDestination,
      baggage: snapshot.baggageClaim,
    }));
    next.landed = true;
    next.departed = true;
    next.gateDestination = snapshot.gateDestination;
    next.baggageClaim = snapshot.baggageClaim;
  } else if (landed && snapshot.baggageClaim && snapshot.baggageClaim !== notified.baggageClaim) {
    push('baggage', copy.baggage({ baggage: snapshot.baggageClaim }));
    next.baggageClaim = snapshot.baggageClaim;
  }

  return { messages, notified: next };
}

/**
 * Cuándo volver a preguntar a FlightAware (cada consulta cuesta). Devuelve
 * null cuando el vuelo ya terminó y no hace falta seguirlo.
 */
export function nextCheckAt(snapshot, now) {
  if (snapshot.cancelled) return null;
  const arrivedAt = ms(snapshot.actualIn) ?? ms(snapshot.actualOn);
  if (arrivedAt != null) {
    // Tras aterrizar seguimos un rato por la cinta de equipaje.
    return now - arrivedAt > 45 * MINUTE || snapshot.baggageClaim ? null : now + 10 * MINUTE;
  }
  const scheduledIn = ms(snapshot.estimatedIn) ?? ms(snapshot.scheduledIn);
  if (scheduledIn != null && now - scheduledIn > 12 * HOUR) return null;

  if (snapshot.actualOff || snapshot.actualOut) {
    const landing = ms(snapshot.estimatedOn) ?? scheduledIn;
    if (landing != null && landing - now > 45 * MINUTE) return now + 15 * MINUTE;
    return now + 5 * MINUTE;
  }

  const departure = departureMs(snapshot);
  if (departure == null) return now + 6 * HOUR;
  const until = departure - now;
  if (until > 48 * HOUR) return Math.min(now + 12 * HOUR, departure - 48 * HOUR);
  if (until > 6 * HOUR) return Math.min(now + 2 * HOUR, departure - 6 * HOUR);
  if (until > 4 * HOUR) return now + 20 * MINUTE;
  return now + 5 * MINUTE;
}
