// Marcador de ciudad del Itinerario (número de visita, banderas de inicio y
// fin). Lo comparten el mapa de Google y el mapa sin conexión.

function itineraryFlag(kind) {
  const flag = document.createElement('span');
  flag.className = `google-itinerary-city-marker__flag google-itinerary-city-marker__flag--${kind}`;
  flag.setAttribute('aria-hidden', 'true');
  return flag;
}

export function updateItineraryCityContent(marker, city, color, t, {
  origin = false,
  visits = [],
  finish = false,
} = {}) {
  marker.className = 'google-itinerary-city-marker'
    + (origin ? ' is-origin' : '')
    + (finish ? ' is-finish' : '')
    + (visits.length > 1 ? ' has-repeated-visits' : '');
  if (color) marker.style.setProperty('--itinerary-city-color', color);
  else marker.style.removeProperty('--itinerary-city-color');
  marker.setAttribute('role', 'img');
  const cityName = city.name || city.displayName || t('city');
  const normalizedVisits = visits
    .map((visit) => ({
      sequence: Number(visit?.sequence) || null,
      color: visit?.color || color || null,
    }))
    .filter((visit) => visit.sequence != null);
  const numbers = normalizedVisits.map((visit) => visit.sequence);

  if (origin && numbers.length) {
    marker.setAttribute(
      'aria-label',
      `${t('origin')}: ${cityName} · ${numbers.join(', ')}. ${cityName}`
    );
  } else if (origin) {
    marker.setAttribute('aria-label', `${t('origin')}: ${cityName}`);
  } else if (numbers.length) {
    marker.setAttribute('aria-label', `${numbers.join(', ')}. ${cityName}`);
  } else {
    marker.setAttribute('aria-label', cityName);
  }

  marker.replaceChildren();
  if (origin) marker.append(itineraryFlag('origin'));

  normalizedVisits.forEach((visit) => {
    const dot = document.createElement('span');
    dot.className = 'google-itinerary-city-marker__dot';
    dot.style.setProperty(
      '--itinerary-visit-color',
      visit.color || color || '#111111'
    );
    dot.textContent = String(visit.sequence);
    marker.append(dot);
  });

  if (finish) marker.append(itineraryFlag('finish'));
}

export function itineraryCityContent(city, color, t, options = {}) {
  const marker = document.createElement('div');
  updateItineraryCityContent(marker, city, color, t, options);
  return marker;
}
