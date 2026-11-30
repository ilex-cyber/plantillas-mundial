// Capa de acceso a la API. React solo llama a estas funciones; no arma URLs en los componentes.
// La sesion viaja en una cookie httpOnly que el navegador envia solo (misma URL que la API):
// el codigo de React nunca ve ni guarda el token.

// Evento que avisa a la aplicacion que la sesion expiro (la API respondio 401)
export const EVENTO_SESION_EXPIRADA = 'pm:sesion-expirada';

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
    credentials: 'same-origin',
    headers: { Accept: 'application/json', ...(datos ? { 'Content-Type': 'application/json' } : {}) },
    body: datos ? JSON.stringify(datos) : undefined,
  });
  const cuerpo = await respuesta.json().catch(() => null);
  if (respuesta.status === 401 && !ruta.startsWith('/api/auth/')) {
    window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
  }
  if (!respuesta.ok || !cuerpo?.ok) {
    throw new ErrorApi(cuerpo?.error ?? `La API respondió ${respuesta.status}`, respuesta.status, cuerpo?.errores);
  }
  return cuerpo;
}

// ---- Sesion ----
export function iniciarSesion(usuario, contrasena) {
  return pedir('/api/auth/login', undefined, { metodo: 'POST', datos: { usuario, contrasena } });
}

export function obtenerSesion(signal) {
  return pedir('/api/auth/sesion', signal);
}

export function cerrarSesion() {
  return pedir('/api/auth/logout', undefined, { metodo: 'POST' });
}

// ---- Plantillas ----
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

// ---- Administracion ----
export function obtenerUsuarios(signal) {
  return pedir('/api/usuarios', signal);
}

export function obtenerRoles(signal) {
  return pedir('/api/roles', signal);
}
