// Capa de acceso a la API. React solo llama a estas funciones; no arma URLs en los componentes.

async function pedir(ruta, signal) {
  const respuesta = await fetch(ruta, { signal, headers: { Accept: 'application/json' } });
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !cuerpo?.ok) {
    throw new Error(cuerpo?.error ?? `La API respondió ${respuesta.status}`);
  }
  return cuerpo;
}

export function obtenerEquipos(signal) {
  return pedir('/api/equipos', signal);
}

export function obtenerJugadores({ equipo, posicion }, signal) {
  const params = new URLSearchParams();
  if (equipo) params.set('equipo', equipo);
  if (posicion) params.set('posicion', posicion);
  const consulta = params.toString();
  return pedir(`/api/jugadores${consulta ? `?${consulta}` : ''}`, signal);
}
