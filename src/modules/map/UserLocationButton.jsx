import { useEffect, useRef } from 'react';
import { IconCurrentLocation, IconCurrentLocationOff } from '@tabler/icons-react';
import { resumeUserLocation, startUserLocation, useUserLocation } from './userLocation.js';
import './UserLocation.css';

/**
 * Círculo de 40 px «Mi ubicación» en la columna de círculos del mapa.
 * Primer toque: pide GPS y brújula y centra el mapa al llegar el primer punto.
 * Después, cada toque vuelve a centrar.
 */
export function UserLocationButton({ onCenter, placesView = false, t }) {
  const location = useUserLocation();
  const pendingCenterRef = useRef(false);
  const onCenterRef = useRef(onCenter);
  onCenterRef.current = onCenter;

  useEffect(() => {
    resumeUserLocation();
  }, []);

  useEffect(() => {
    if (!pendingCenterRef.current || !location.position) return;
    pendingCenterRef.current = false;
    onCenterRef.current?.(location.position);
  }, [location.position]);

  const denied = location.status === 'denied' || location.status === 'unavailable';
  const active = location.status === 'on';
  const label = denied
    ? t('myLocationDenied')
    : t('myLocation');

  const handleClick = () => {
    // Sin esperar nada: iOS solo concede la brújula dentro del mismo toque.
    if (location.position && location.status === 'on') {
      if (!location.compass) startUserLocation();
      onCenterRef.current?.(location.position);
      return;
    }
    pendingCenterRef.current = true;
    startUserLocation();
  };

  const Icon = denied ? IconCurrentLocationOff : IconCurrentLocation;
  return (
    <div className={'map-locate-capsule' + (placesView ? ' is-places-view' : '')} data-map-locate>
      <button
        type="button"
        className={'map-locate-capsule__button'
          + (active ? ' is-active' : '')
          + (location.status === 'locating' ? ' is-locating' : '')}
        aria-label={label}
        title={label}
        aria-pressed={active}
        onClick={handleClick}
      >
        <Icon size={19} stroke={1.9} aria-hidden="true" />
      </button>
    </div>
  );
}
