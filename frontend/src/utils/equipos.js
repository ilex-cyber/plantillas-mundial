// Colores de la camiseta de cada seleccion (por codigo de pais). Con ellos se dibuja el avatar
// ilustrado de cada jugador cuando todavia no tiene foto.
export const UNIFORMES = {
  QAT: { base: '#8a1538', detalle: '#ffffff', numero: '#ffffff', patron: 'liso' },
  MEX: { base: '#0b6b3a', detalle: '#ffffff', numero: '#ffffff', patron: 'liso', acento: '#c8102e' },
  ARG: { base: '#75aadb', detalle: '#ffffff', numero: '#14213d', patron: 'rayas' },
  FRA: { base: '#1b2a5c', detalle: '#ffffff', numero: '#ffffff', patron: 'liso', acento: '#e1251b' },
  CRO: { base: '#e2231a', detalle: '#ffffff', numero: '#1c2a6b', patron: 'cuadros' },
  ESP: { base: '#c60b1e', detalle: '#ffc400', numero: '#ffc400', patron: 'liso' },
  GER: { base: '#f4f4f4', detalle: '#111111', numero: '#111111', patron: 'liso' },
  ENG: { base: '#f4f4f4', detalle: '#1b2a5c', numero: '#1b2a5c', patron: 'liso' },
  POR: { base: '#a6192e', detalle: '#006a44', numero: '#f2c94c', patron: 'liso' },
  MAR: { base: '#c1272d', detalle: '#006233', numero: '#ffffff', patron: 'liso' },
};

const NEUTRO = { base: '#3b4466', detalle: '#ffffff', numero: '#ffffff', patron: 'liso' };
export const uniformeDe = (pais) => UNIFORMES[pais] ?? NEUTRO;

export const ABREVIATURA = { Portero: 'POR', Defensa: 'DEF', Mediocampista: 'MED', Delantero: 'DEL' };

export const RAREZAS = ['leyenda', 'oro', 'plata', 'bronce'];
export const NOMBRE_RAREZA = { leyenda: 'Leyenda', oro: 'Oro', plata: 'Plata', bronce: 'Bronce' };

// Numero entero estable a partir de un texto (para variar detalles del avatar sin azar)
export function semilla(texto) {
  let h = 2166136261;
  for (const c of String(texto)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}

export function iniciales(nombre) {
  const partes = String(nombre).split(' ').filter(Boolean);
  return (partes.length > 1 ? partes[0][0] + partes.at(-1)[0] : partes[0]?.slice(0, 2) ?? '').toUpperCase();
}
