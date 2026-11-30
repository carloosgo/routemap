import { Component } from 'react';

/**
 * Si el mapa sin conexión falla (p. ej. su archivo no está en el teléfono),
 * se queda el fondo del mapa en lugar de tumbar toda la app.
 */
export class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('[Atlas] offline map failed', error);
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}
