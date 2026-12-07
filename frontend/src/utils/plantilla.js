// Formaciones, evaluacion de una alineacion y simulacion de un partido amistoso.
// Los puestos (indice 0 = portero) coinciden con FORMACIONES del backend (juego.controller.js).

const P = 'Portero', D = 'Defensa', M = 'Mediocampista', F = 'Delantero';

// x, y en % sobre la cancha (el equipo ataca hacia arriba)
export const FORMACIONES = {
  '4-3-3': [
    [P, 50, 89], [D, 14, 69], [D, 37, 73], [D, 63, 73], [D, 86, 69],
    [M, 28, 49], [M, 50, 53], [M, 72, 49], [F, 20, 24], [F, 50, 17], [F, 80, 24],
  ],
  '4-4-2': [
    [P, 50, 89], [D, 14, 69], [D, 37, 73], [D, 63, 73], [D, 86, 69],
    [M, 13, 46], [M, 37, 50], [M, 63, 50], [M, 87, 46], [F, 36, 21], [F, 64, 21],
  ],
  '3-5-2': [
    [P, 50, 89], [D, 25, 72], [D, 50, 75], [D, 75, 72],
    [M, 10, 47], [M, 30, 52], [M, 50, 42], [M, 70, 52], [M, 90, 47], [F, 36, 20], [F, 64, 20],
  ],
  '4-2-3-1': [
    [P, 50, 89], [D, 14, 69], [D, 37, 73], [D, 63, 73], [D, 86, 69],
    [M, 36, 56], [M, 64, 56], [M, 18, 37], [M, 50, 35], [M, 82, 37], [F, 50, 15],
  ],
  '5-3-2': [
    [P, 50, 89], [D, 8, 63], [D, 29, 71], [D, 50, 74], [D, 71, 71], [D, 92, 63],
    [M, 28, 47], [M, 50, 51], [M, 72, 47], [F, 36, 21], [F, 64, 21],
  ],
};

export const NOMBRES_FORMACION = Object.keys(FORMACIONES);

// Valoracion efectiva de un jugador en un puesto: fuera de su posicion rinde menos
export function rendimiento(jugador, requerida) {
  if (!jugador) return 0;
  if (jugador.posicion === requerida) return jugador.valoracion;
  if (jugador.posicion === P || requerida === P) return jugador.valoracion - 25;
  return jugador.valoracion - 8;
}

// puestos: { [indice]: claveJugador }  ·  mapa: { [clave]: jugador }
export function evaluarPlantilla(formacion, puestos, mapa) {
  const lugares = FORMACIONES[formacion] ?? FORMACIONES['4-3-3'];
  let suma = 0, completos = 0, enPosicion = 0;
  const porEquipo = {};
  lugares.forEach(([requerida], i) => {
    const j = mapa[puestos[i]];
    if (!j) return;
    completos++;
    suma += rendimiento(j, requerida);
    if (j.posicion === requerida) enPosicion++;
    porEquipo[j.equipo] = (porEquipo[j.equipo] ?? 0) + 1;
  });
  // Quimica: jugadores en su posicion (hasta 66) + companeros de la misma seleccion (hasta 34)
  const enlaces = Object.values(porEquipo).reduce((s, n) => s + Math.max(0, n - 1), 0);
  const quimica = Math.min(100, enPosicion * 6 + Math.min(34, enlaces * 4));
  const media = completos ? Math.round(suma / completos) : 0;
  // Poder de juego: los puestos vacios cuentan como cero
  const poder = Math.round((suma / 11) * (0.85 + 0.15 * (quimica / 100)));
  return { media, quimica, poder, completos, enPosicion };
}

// Generador pseudoaleatorio con semilla (las pruebas pueden repetir un partido exacto)
export function generador(semilla = Date.now()) {
  let s = semilla >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
}

// Simula 90 minutos: cada equipo tiene una probabilidad de gol por minuto segun la diferencia de poder.
// Devuelve los goles en orden con el minuto y el autor (los delanteros anotan mas seguido).
export function simularPartido(local, visitante, azar = Math.random) {
  const diferencia = (local.poder - visitante.poder) / 10;
  const esperados = {
    local: Math.min(4.5, Math.max(0.2, 1.35 * Math.exp(diferencia * 0.55))),
    visitante: Math.min(4.5, Math.max(0.2, 1.2 * Math.exp(-diferencia * 0.55))),
  };
  const peso = { Delantero: 6, Mediocampista: 3, Defensa: 1, Portero: 0.05 };
  const autor = (jugadores) => {
    const total = jugadores.reduce((s, j) => s + (peso[j.posicion] ?? 1), 0);
    let tiro = azar() * total;
    for (const j of jugadores) {
      tiro -= peso[j.posicion] ?? 1;
      if (tiro <= 0) return j;
    }
    return jugadores.at(-1);
  };
  const goles = [];
  for (let minuto = 1; minuto <= 90; minuto++) {
    for (const lado of ['local', 'visitante']) {
      if (azar() < esperados[lado] / 90) {
        const equipo = lado === 'local' ? local : visitante;
        goles.push({ minuto, lado, autor: equipo.jugadores.length ? autor(equipo.jugadores).nombre : equipo.nombre });
      }
    }
  }
  const marcador = {
    local: goles.filter((g) => g.lado === 'local').length,
    visitante: goles.filter((g) => g.lado === 'visitante').length,
  };
  const resultado = marcador.local > marcador.visitante ? 'victoria' : marcador.local < marcador.visitante ? 'derrota' : 'empate';
  return { goles, marcador, resultado };
}
