// Reglas de validacion de un jugador. Las mismas reglas se aplican en React (frontend/src/utils)
// para avisar al usuario antes de enviar, pero la API nunca confia en el cliente: valida otra vez aqui.

export const POSICIONES = ['Portero', 'Defensa', 'Mediocampista', 'Delantero'];
const PATRON_NOMBRE = /^\p{L}[\p{L} .'-]*$/u;

export function validarJugador(entrada = {}) {
  const errores = {};

  const nombre = typeof entrada.nombre === 'string' ? entrada.nombre.trim().replace(/\s+/g, ' ') : '';
  if (!nombre) {
    errores.nombre = 'El nombre es obligatorio';
  } else if (nombre.length < 3 || nombre.length > 60) {
    errores.nombre = 'El nombre debe tener entre 3 y 60 caracteres';
  } else if (!PATRON_NOMBRE.test(nombre)) {
    errores.nombre = 'El nombre solo admite letras, espacios, punto, apóstrofo y guion';
  }

  const equipo = Number(entrada.equipo);
  if (entrada.equipo === '' || entrada.equipo == null || !Number.isInteger(equipo) || equipo < 1) {
    errores.equipo = 'Selecciona una selección';
  }

  if (!POSICIONES.includes(entrada.posicion)) {
    errores.posicion = `La posición debe ser una de: ${POSICIONES.join(', ')}`;
  }

  const dorsal = Number(entrada.dorsal);
  if (entrada.dorsal === '' || entrada.dorsal == null || !Number.isInteger(dorsal) || dorsal < 1 || dorsal > 26) {
    errores.dorsal = 'El dorsal debe ser un número entero entre 1 y 26';
  }

  return {
    valido: Object.keys(errores).length === 0,
    errores,
    datos: { nombre, equipo, posicion: entrada.posicion, dorsal },
  };
}
