// Capa de acceso a la API. React solo llama a estas funciones; no arma URLs en los componentes.

// Error de la API con el codigo HTTP y, si existen, los errores por campo
export class ErrorApi extends Error {
  constructor(mensaje, estado, errores = {}) {
    super(mensaje);
    this.estado = estado;
    this.errores = errores;
  }
}

async function pedir(ruta, signal, { metodo = 'GET', datos } = {}) {
  const respuesta = await fetch(ruta, {
    method: metodo,
    signal,
    headers: { Accept: 'application/json', ...(datos ? { 'Content-Type': 'application/json' } : {}) },
    body: datos ? JSON.stringify(datos) : undefined,
  });
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !cuerpo?.ok) {
    throw new ErrorApi(cuerpo?.error ?? `La API respondió ${respuesta.status}`, respuesta.status, cuerpo?.errores);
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

export function crearJugador(datos) {
  return pedir('/api/jugadores', undefined, { metodo: 'POST', datos });
}

export function actualizarJugador(clave, datos) {
  return pedir(`/api/jugadores/${clave}`, undefined, { metodo: 'PUT', datos });
}

export function eliminarJugador(clave) {
  return pedir(`/api/jugadores/${clave}`, undefined, { metodo: 'DELETE' });
}
