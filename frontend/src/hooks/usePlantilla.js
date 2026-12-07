import { useCallback, useEffect, useState } from 'react';
import { obtenerEquipos, obtenerJugadores } from '../api/plantillaApi.js';

// Hook que concentra el estado de la consulta: equipos, jugadores, carga y error.
// filtros = null cuando el rol no puede ver jugadores: entonces no se hace ninguna peticion.
export function usePlantilla(filtros) {
  const activo = filtros !== null;
  const [equipos, setEquipos] = useState([]);
  const [jugadores, setJugadores] = useState([]);
  const [estado, setEstado] = useState('cargando'); // cargando | listo | error
  const [error, setError] = useState(null);
  const [intento, setIntento] = useState(0);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  // Lista de selecciones para el filtro (una vez, o al reintentar)
  useEffect(() => {
    if (!activo) return undefined;
    const control = new AbortController();
    obtenerEquipos(control.signal)
      .then((r) => setEquipos(r.data))
      .catch((e) => e.name !== 'AbortError' && setEquipos([]));
    return () => control.abort();
  }, [intento, activo]);

  // Jugadores: se vuelve a consultar cada vez que cambia un filtro.
  // AbortController cancela la peticion anterior si el usuario cambia rapido de filtro.
  useEffect(() => {
    if (!activo) return undefined;
    const control = new AbortController();
    setEstado('cargando');
    setError(null);
    obtenerJugadores(filtros, control.signal)
      .then((r) => {
        setJugadores(r.data);
        setEstado('listo');
      })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        setError(e.message);
        setEstado('error');
      });
    return () => control.abort();
  }, [filtros?.equipo, filtros?.posicion, intento, activo]);

  return { equipos, jugadores, estado, error, reintentar };
}
