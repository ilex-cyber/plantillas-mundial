import { useCallback, useEffect, useState } from 'react';
import { obtenerEstadoJuego, obtenerAlbum } from '../api/plantillaApi.js';

// Estado del juego compartido por todas las pestañas: sobres disponibles, avance y album completo.
// "activo" es false cuando el rol no tiene juego:jugar (asi no se hace ninguna peticion).
export function useJuego(activo) {
  const [estado, setEstado] = useState(null);
  const [album, setAlbum] = useState([]);
  const [carga, setCarga] = useState(activo ? 'cargando' : 'inactivo');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!activo) return undefined;
    const control = new AbortController();
    Promise.all([obtenerEstadoJuego(control.signal), obtenerAlbum(control.signal)])
      .then(([e, a]) => {
        setEstado(e.data);
        setAlbum(a.data);
        setCarga('listo');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setCarga('error');
      });
    return () => control.abort();
  }, [activo, version]);

  return { estado, setEstado, album, carga, error, recargar };
}
