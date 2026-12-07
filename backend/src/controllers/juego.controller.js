import { randomInt } from 'node:crypto';
import { pool, comoUsuario } from '../db/pool.js';
import { COLUMNAS } from './plantilla.controller.js';

// Reglas del juego
export const SOBRES_DIARIOS = 3;          // sobres gratis que se recargan cada dia
export const CARTAS_POR_SOBRE = 5;
export const REPETIDAS_POR_CANJE = 5;     // 5 estampas repetidas = 1 sobre extra
export const MAX_PLANTILLAS = 10;
// Los sobres diarios se recargan a la medianoche de esta zona horaria (la base trabaja en UTC)
const ZONA = process.env.ZONA_HORARIA || 'America/Mexico_City';
// Probabilidad (en %) de cada rareza por carta. La ultima carta de cada sobre es plata o mejor.
const PROBABILIDAD = [['leyenda', 4], ['oro', 18], ['plata', 33], ['bronce', 45]];

// Puestos de cada formacion (indice 0 = portero). React usa la misma lista para dibujar la cancha.
export const FORMACIONES = {
  '4-3-3':   ['Portero', ...Array(4).fill('Defensa'), ...Array(3).fill('Mediocampista'), ...Array(3).fill('Delantero')],
  '4-4-2':   ['Portero', ...Array(4).fill('Defensa'), ...Array(4).fill('Mediocampista'), ...Array(2).fill('Delantero')],
  '3-5-2':   ['Portero', ...Array(3).fill('Defensa'), ...Array(5).fill('Mediocampista'), ...Array(2).fill('Delantero')],
  '4-2-3-1': ['Portero', ...Array(4).fill('Defensa'), ...Array(5).fill('Mediocampista'), 'Delantero'],
  '5-3-2':   ['Portero', ...Array(5).fill('Defensa'), ...Array(3).fill('Mediocampista'), ...Array(2).fill('Delantero')],
};

const SELECT_CON_EQUIPO = `SELECT ${COLUMNAS}
   FROM jugadores j JOIN equipo e ON e.clave = j.equipo
   LEFT JOIN jugador_foto f ON f.jugador = j.clave`;

// Sobres disponibles, avance del album y repetidas. Con bloquear=true toma la fila del usuario
// con FOR UPDATE, asi dos clics simultaneos no pueden abrir el mismo sobre dos veces.
async function estadoDe(cliente, usuario, bloquear = false) {
  await cliente.query('INSERT INTO juego_usuario (usuario) VALUES ($1) ON CONFLICT DO NOTHING', [usuario]);
  const { rows } = await cliente.query(
    `SELECT g.sobres_extra,
            (SELECT count(*) FROM sobres s
              WHERE s.usuario = g.usuario AND s.tipo = 'diario' AND s.abierto >= (date_trunc('day', now() AT TIME ZONE $2) AT TIME ZONE $2))::int AS diarios_abiertos,
            (SELECT count(*) FROM sobres s WHERE s.usuario = g.usuario)::int AS sobres_abiertos,
            (SELECT count(*) FROM coleccion c WHERE c.usuario = g.usuario)::int AS distintas,
            (SELECT COALESCE(sum(c.cantidad - 1), 0) FROM coleccion c WHERE c.usuario = g.usuario)::int AS repetidas,
            (SELECT count(*) FROM jugadores)::int AS total,
            (date_trunc('day', now() AT TIME ZONE $2) + interval '1 day') AT TIME ZONE $2 AS proximo_reinicio
       FROM juego_usuario g WHERE g.usuario = $1 ${bloquear ? 'FOR UPDATE OF g' : ''}`,
    [usuario, ZONA]
  );
  const e = rows[0];
  const diarios = Math.max(0, SOBRES_DIARIOS - e.diarios_abiertos);
  return {
    sobres: { diarios, extra: e.sobres_extra, total: diarios + e.sobres_extra, por_dia: SOBRES_DIARIOS },
    proximo_reinicio: e.proximo_reinicio,
    sobres_abiertos: e.sobres_abiertos,
    album: { distintas: e.distintas, total: e.total, repetidas: e.repetidas },
    canje: { repetidas_por_sobre: REPETIDAS_POR_CANJE, disponible: e.repetidas >= REPETIDAS_POR_CANJE },
    cartas_por_sobre: CARTAS_POR_SOBRE,
  };
}

// GET /api/juego/estado
export async function estado(req, res, next) {
  try {
    res.json({ ok: true, data: await estadoDe(pool, req.usuario.clave) });
  } catch (err) {
    next(err);
  }
}

// GET /api/juego/album -> todos los jugadores con cuantas copias tiene el usuario (0 = le falta)
export async function album(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT ${COLUMNAS}, COALESCE(c.cantidad, 0)::int AS cantidad, c.obtenida
         FROM jugadores j JOIN equipo e ON e.clave = j.equipo
         LEFT JOIN jugador_foto f ON f.jugador = j.clave
         LEFT JOIN coleccion c   ON c.jugador = j.clave AND c.usuario = $1
        ORDER BY e.nom_equipo, j.dorsal`,
      [req.usuario.clave]
    );
    res.json({ ok: true, total: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
}

// Elige la rareza de una carta con numeros aleatorios criptograficos (no predecibles)
function sortearRareza(garantizada) {
  const opciones = garantizada ? PROBABILIDAD.filter(([r]) => r !== 'bronce') : PROBABILIDAD;
  const suma = opciones.reduce((s, [, p]) => s + p, 0);
  let tiro = randomInt(suma);
  for (const [rareza, p] of opciones) {
    if (tiro < p) return rareza;
    tiro -= p;
  }
  return opciones.at(-1)[0];
}

// Arma un sobre de jugadores distintos entre si
export function armarSobre(catalogo, cartas = CARTAS_POR_SOBRE) {
  const elegidos = [];
  for (let i = 0; i < cartas; i++) {
    const libres = catalogo.filter((j) => !elegidos.includes(j.clave));
    const garantizada = i === cartas - 1;
    const rareza = sortearRareza(garantizada);
    let candidatos = libres.filter((j) => j.rareza === rareza);
    // Si ya no queda esa rareza: otra que respete la garantia y, en ultimo caso, cualquiera
    if (candidatos.length === 0 && garantizada) candidatos = libres.filter((j) => j.rareza !== 'bronce');
    if (candidatos.length === 0) candidatos = libres;
    if (candidatos.length === 0) break;
    elegidos.push(candidatos[randomInt(candidatos.length)].clave);
  }
  return elegidos;
}

// POST /api/juego/sobres -> abre un sobre: primero los diarios, luego los extra
export async function abrirSobre(req, res, next) {
  const usuario = req.usuario.clave;
  try {
    const resultado = await comoUsuario(req.usuario.usuario, async (c) => {
      const antes = await estadoDe(c, usuario, true);
      if (antes.sobres.total === 0) return null;
      const tipo = antes.sobres.diarios > 0 ? 'diario' : 'extra';
      if (tipo === 'extra') {
        await c.query('UPDATE juego_usuario SET sobres_extra = sobres_extra - 1 WHERE usuario = $1', [usuario]);
      }
      const { rows: catalogo } = await c.query('SELECT clave, rareza FROM jugadores');
      const claves = armarSobre(catalogo);
      const nuevas = new Set();
      for (const jugador of claves) {
        const { rows } = await c.query(
          `INSERT INTO coleccion (usuario, jugador, cantidad) VALUES ($1, $2, 1)
           ON CONFLICT (usuario, jugador) DO UPDATE SET cantidad = coleccion.cantidad + 1
           RETURNING cantidad`, [usuario, jugador]);
        if (rows[0].cantidad === 1) nuevas.add(jugador);
      }
      await c.query('INSERT INTO sobres (usuario, tipo, jugadores) VALUES ($1, $2, $3)', [usuario, tipo, claves]);
      // Las cartas se revelan de menor a mayor valoracion: la mejor siempre queda al final
      const { rows: cartas } = await c.query(
        `${SELECT_CON_EQUIPO} WHERE j.clave = ANY($1) ORDER BY j.valoracion, j.clave`, [claves]);
      return {
        tipo,
        cartas: cartas.map((j) => ({ ...j, nueva: nuevas.has(j.clave) })),
        estado: await estadoDe(c, usuario),
      };
    });
    if (!resultado) {
      return res.status(409).json({
        ok: false,
        error: `Ya abriste tus ${SOBRES_DIARIOS} sobres de hoy. Vuelve mañana o canjea repetidas por un sobre extra`,
      });
    }
    res.status(201).json({ ok: true, mensaje: 'Sobre abierto', data: resultado });
  } catch (err) {
    next(err);
  }
}

// POST /api/juego/canje -> entrega 5 repetidas (las de menor valoracion) a cambio de 1 sobre extra
export async function canjearRepetidas(req, res, next) {
  const usuario = req.usuario.clave;
  try {
    const resultado = await comoUsuario(req.usuario.usuario, async (c) => {
      const antes = await estadoDe(c, usuario, true);
      if (antes.album.repetidas < REPETIDAS_POR_CANJE) return null;
      const { rows } = await c.query(
        `SELECT c.jugador, c.cantidad - 1 AS sobrantes, j.nombre_jugador AS nombre
           FROM coleccion c JOIN jugadores j ON j.clave = c.jugador
          WHERE c.usuario = $1 AND c.cantidad > 1
          ORDER BY j.valoracion, j.clave`, [usuario]);
      let faltan = REPETIDAS_POR_CANJE;
      const entregadas = [];
      for (const r of rows) {
        if (faltan === 0) break;
        const n = Math.min(faltan, r.sobrantes);
        await c.query('UPDATE coleccion SET cantidad = cantidad - $3 WHERE usuario = $1 AND jugador = $2',
          [usuario, r.jugador, n]);
        entregadas.push({ clave: r.jugador, nombre: r.nombre, cantidad: n });
        faltan -= n;
      }
      await c.query('UPDATE juego_usuario SET sobres_extra = sobres_extra + 1 WHERE usuario = $1', [usuario]);
      return { entregadas, estado: await estadoDe(c, usuario) };
    });
    if (!resultado) {
      return res.status(409).json({
        ok: false, error: `Necesitas al menos ${REPETIDAS_POR_CANJE} estampas repetidas para canjear un sobre`,
      });
    }
    res.json({ ok: true, mensaje: 'Canje realizado: ganaste un sobre extra', data: resultado });
  } catch (err) {
    next(err);
  }
}

// GET /api/juego/ranking -> los coleccionistas con mas estampas distintas
export async function ranking(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT u.usuario, u.nombre, count(c.jugador)::int AS distintas,
              count(c.jugador) FILTER (WHERE j.rareza = 'leyenda')::int AS leyendas,
              COALESCE(sum(c.cantidad), 0)::int AS estampas
         FROM usuarios u
         LEFT JOIN coleccion c ON c.usuario = u.clave
         LEFT JOIN jugadores j ON j.clave = c.jugador
        WHERE u.activo
        GROUP BY u.clave
        ORDER BY distintas DESC, leyendas DESC, u.usuario
        LIMIT 10`
    );
    res.json({ ok: true, data: rows });
  } catch (err) {
    next(err);
  }
}

// ---------- Plantillas (alineaciones) del usuario ----------

async function plantillasDe(cliente, usuario, clave = null) {
  const { rows } = await cliente.query(
    `SELECT p.clave, p.nombre, p.formacion, p.creada, p.actualizada,
            COALESCE(json_agg(json_build_object('puesto', pp.puesto, 'jugador', pp.jugador)
                     ORDER BY pp.puesto) FILTER (WHERE pp.puesto IS NOT NULL), '[]') AS puestos
       FROM plantillas_usuario p
       LEFT JOIN plantilla_puesto pp ON pp.plantilla = p.clave
      WHERE p.usuario = $1 AND ($2::int IS NULL OR p.clave = $2)
      GROUP BY p.clave
      ORDER BY p.actualizada DESC`,
    [usuario, clave]
  );
  return rows;
}

// Valida { nombre, formacion, puestos: [{ puesto, jugador }] }. Una plantilla puede guardarse
// incompleta (borrador); los jugadores tienen que estar en la coleccion del usuario.
function validarPlantilla(entrada = {}) {
  const errores = {};
  const nombre = typeof entrada.nombre === 'string' ? entrada.nombre.trim().replace(/\s+/g, ' ') : '';
  if (nombre.length < 3 || nombre.length > 40) errores.nombre = 'El nombre debe tener entre 3 y 40 caracteres';
  if (!FORMACIONES[entrada.formacion]) {
    errores.formacion = `La formación debe ser una de: ${Object.keys(FORMACIONES).join(', ')}`;
  }
  const puestos = Array.isArray(entrada.puestos) ? entrada.puestos : [];
  if (!Array.isArray(entrada.puestos)) errores.puestos = 'Faltan los puestos de la plantilla';
  const vistosPuesto = new Set();
  const vistosJugador = new Set();
  for (const p of puestos) {
    const puesto = Number(p?.puesto);
    const jugador = Number(p?.jugador);
    if (!Number.isInteger(puesto) || puesto < 0 || puesto > 10 || !Number.isInteger(jugador) || jugador < 1) {
      errores.puestos = 'Cada puesto necesita un número de 0 a 10 y un jugador';
      break;
    }
    if (vistosPuesto.has(puesto)) { errores.puestos = `El puesto ${puesto} está repetido`; break; }
    if (vistosJugador.has(jugador)) { errores.puestos = 'Un jugador no puede ocupar dos puestos'; break; }
    vistosPuesto.add(puesto);
    vistosJugador.add(jugador);
  }
  return {
    valido: Object.keys(errores).length === 0,
    errores,
    datos: { nombre, formacion: entrada.formacion, puestos: puestos.map((p) => ({ puesto: Number(p.puesto), jugador: Number(p.jugador) })) },
  };
}

// Revisa que todos los jugadores esten en la coleccion; devuelve los que no
async function noColeccionados(cliente, usuario, puestos) {
  if (puestos.length === 0) return [];
  const { rows } = await cliente.query(
    'SELECT jugador FROM coleccion WHERE usuario = $1 AND jugador = ANY($2)',
    [usuario, puestos.map((p) => p.jugador)]);
  const tiene = new Set(rows.map((r) => r.jugador));
  return puestos.filter((p) => !tiene.has(p.jugador)).map((p) => p.jugador);
}

async function guardarPuestos(c, plantilla, puestos) {
  await c.query('DELETE FROM plantilla_puesto WHERE plantilla = $1', [plantilla]);
  for (const p of puestos) {
    await c.query('INSERT INTO plantilla_puesto (plantilla, puesto, jugador) VALUES ($1, $2, $3)',
      [plantilla, p.puesto, p.jugador]);
  }
}

function errorNombreRepetido(err, res) {
  if (err.code === '23505') {
    const mensaje = 'Ya tienes una plantilla con ese nombre';
    res.status(409).json({ ok: false, error: mensaje, errores: { nombre: mensaje } });
    return true;
  }
  return false;
}

// GET /api/juego/plantillas
export async function listarPlantillas(req, res, next) {
  try {
    const data = await plantillasDe(pool, req.usuario.clave);
    res.json({ ok: true, total: data.length, data, formaciones: FORMACIONES });
  } catch (err) {
    next(err);
  }
}

// POST /api/juego/plantillas
export async function crearPlantilla(req, res, next) {
  const { valido, errores, datos } = validarPlantilla(req.body);
  if (!valido) return res.status(400).json({ ok: false, error: 'Datos inválidos', errores });
  const usuario = req.usuario.clave;
  try {
    const faltan = await noColeccionados(pool, usuario, datos.puestos);
    if (faltan.length) {
      return res.status(400).json({ ok: false, error: 'Solo puedes alinear jugadores que tengas en tu álbum', jugadores: faltan });
    }
    const creada = await comoUsuario(req.usuario.usuario, async (c) => {
      const { rows: cuenta } = await c.query(
        'SELECT count(*)::int AS n FROM plantillas_usuario WHERE usuario = $1', [usuario]);
      if (cuenta[0].n >= MAX_PLANTILLAS) return null;
      const { rows } = await c.query(
        'INSERT INTO plantillas_usuario (usuario, nombre, formacion) VALUES ($1, $2, $3) RETURNING clave',
        [usuario, datos.nombre, datos.formacion]);
      await guardarPuestos(c, rows[0].clave, datos.puestos);
      return (await plantillasDe(c, usuario, rows[0].clave))[0];
    });
    if (!creada) {
      return res.status(409).json({ ok: false, error: `Puedes guardar hasta ${MAX_PLANTILLAS} plantillas` });
    }
    res.status(201).json({ ok: true, mensaje: 'Plantilla creada', data: creada });
  } catch (err) {
    if (!errorNombreRepetido(err, res)) next(err);
  }
}

function claveDe(req, res) {
  if (!/^[1-9]\d*$/.test(req.params.clave)) {
    res.status(400).json({ ok: false, error: 'La clave de la plantilla debe ser un número entero positivo' });
    return null;
  }
  return Number(req.params.clave);
}

// PUT /api/juego/plantillas/:clave
export async function actualizarPlantilla(req, res, next) {
  const clave = claveDe(req, res);
  if (clave === null) return;
  const { valido, errores, datos } = validarPlantilla(req.body);
  if (!valido) return res.status(400).json({ ok: false, error: 'Datos inválidos', errores });
  const usuario = req.usuario.clave;
  try {
    const faltan = await noColeccionados(pool, usuario, datos.puestos);
    if (faltan.length) {
      return res.status(400).json({ ok: false, error: 'Solo puedes alinear jugadores que tengas en tu álbum', jugadores: faltan });
    }
    const actualizada = await comoUsuario(req.usuario.usuario, async (c) => {
      // WHERE usuario = $1: nadie puede modificar la plantilla de otra persona
      const { rowCount } = await c.query(
        `UPDATE plantillas_usuario SET nombre = $3, formacion = $4, actualizada = now()
          WHERE usuario = $1 AND clave = $2`, [usuario, clave, datos.nombre, datos.formacion]);
      if (rowCount === 0) return null;
      await guardarPuestos(c, clave, datos.puestos);
      return (await plantillasDe(c, usuario, clave))[0];
    });
    if (!actualizada) return res.status(404).json({ ok: false, error: 'No existe esa plantilla' });
    res.json({ ok: true, mensaje: 'Plantilla guardada', data: actualizada });
  } catch (err) {
    if (!errorNombreRepetido(err, res)) next(err);
  }
}

// DELETE /api/juego/plantillas/:clave
export async function eliminarPlantilla(req, res, next) {
  const clave = claveDe(req, res);
  if (clave === null) return;
  try {
    const { rows } = await pool.query(
      'DELETE FROM plantillas_usuario WHERE usuario = $1 AND clave = $2 RETURNING clave, nombre',
      [req.usuario.clave, clave]);
    if (rows.length === 0) return res.status(404).json({ ok: false, error: 'No existe esa plantilla' });
    res.json({ ok: true, mensaje: 'Plantilla eliminada', data: rows[0] });
  } catch (err) {
    next(err);
  }
}
