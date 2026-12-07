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

export function crearUsuario(datos) {
  return pedir('/api/usuarios', undefined, { metodo: 'POST', datos });
}

export function actualizarUsuario(clave, datos) {
  return pedir(`/api/usuarios/${clave}`, undefined, { metodo: 'PUT', datos });
}

export function eliminarUsuario(clave) {
  return pedir(`/api/usuarios/${clave}`, undefined, { metodo: 'DELETE' });
}

export function crearRol(datos) {
  return pedir('/api/roles', undefined, { metodo: 'POST', datos });
}

export function actualizarRol(clave, datos) {
  return pedir(`/api/roles/${clave}`, undefined, { metodo: 'PUT', datos });
}

export function eliminarRol(clave) {
  return pedir(`/api/roles/${clave}`, undefined, { metodo: 'DELETE' });
}

export function crearPermiso(datos) {
  return pedir('/api/permisos', undefined, { metodo: 'POST', datos });
}

export function actualizarPermiso(clave, datos) {
  return pedir(`/api/permisos/${clave}`, undefined, { metodo: 'PUT', datos });
}

export function eliminarPermiso(clave) {
  return pedir(`/api/permisos/${clave}`, undefined, { metodo: 'DELETE' });
}

// ---- Fotos de jugadores ----
export const urlFoto = (jugador) => `/api/jugadores/${jugador.clave}/foto?v=${jugador.foto}`;

export function subirFoto(clave, imagen) {
  return pedir(`/api/jugadores/${clave}/foto`, undefined, { metodo: 'PUT', datos: { imagen } });
}

export function quitarFoto(clave) {
  return pedir(`/api/jugadores/${clave}/foto`, undefined, { metodo: 'DELETE' });
}

// ---- Juego: album, sobres y plantillas propias ----
export function obtenerEstadoJuego(signal) {
  return pedir('/api/juego/estado', signal);
}

export function obtenerAlbum(signal) {
  return pedir('/api/juego/album', signal);
}

export function abrirSobre() {
  return pedir('/api/juego/sobres', undefined, { metodo: 'POST' });
}

export function canjearRepetidas() {
  return pedir('/api/juego/canje', undefined, { metodo: 'POST' });
}

export function obtenerRanking(signal) {
  return pedir('/api/juego/ranking', signal);
}

export function obtenerMisPlantillas(signal) {
  return pedir('/api/juego/plantillas', signal);
}

export function crearMiPlantilla(datos) {
  return pedir('/api/juego/plantillas', undefined, { metodo: 'POST', datos });
}

export function actualizarMiPlantilla(clave, datos) {
  return pedir(`/api/juego/plantillas/${clave}`, undefined, { metodo: 'PUT', datos });
}

export function eliminarMiPlantilla(clave) {
  return pedir(`/api/juego/plantillas/${clave}`, undefined, { metodo: 'DELETE' });
}
