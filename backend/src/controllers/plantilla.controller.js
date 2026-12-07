import { pool, db, conUsuario } from '../db/pool.js';
import { and, eq, sql } from 'drizzle-orm';
import { jugadores, equipo, pais, entrenador, jugadorFoto } from '../db/esquema.js';
import { validarJugador, POSICIONES } from '../validaciones/jugador.js';

// Columnas en SQL de texto: las reutiliza juego.controller.js en sus consultas propias de PostgreSQL
// foto: version de la foto subida (marca de tiempo) o null si el jugador usa su avatar ilustrado
export const COLUMNAS = `j.clave, j.nombre_jugador AS nombre, j.posicion, j.dorsal,
                  e.clave AS equipo_clave, e.nom_equipo AS equipo, e.pais,
                  j.valoracion, j.rareza,
                  (extract(epoch FROM f.actualizada) * 1000)::bigint AS foto`;

// ---------- Drizzle ORM ----------
// La misma forma de jugador, declarada con las columnas del esquema de Drizzle
const columnasJugador = {
  clave: jugadores.clave,
  nombre: jugadores.nombre,
  posicion: jugadores.posicion,
  dorsal: jugadores.dorsal,
  equipo_clave: equipo.clave,
  equipo: equipo.nombre,
  pais: equipo.pais,
  valoracion: jugadores.valoracion,
  rareza: jugadores.rareza,
  foto: sql`(extract(epoch FROM ${jugadorFoto.actualizada}) * 1000)::bigint`,
};

// SELECT ... FROM jugadores JOIN equipo LEFT JOIN jugador_foto (cx: db o una transaccion)
function consultaJugadores(cx = db) {
  return cx.select(columnasJugador)
    .from(jugadores)
    .innerJoin(equipo, eq(equipo.clave, jugadores.equipo))
    .leftJoin(jugadorFoto, eq(jugadorFoto.jugador, jugadores.clave));
}

const unJugador = (cx, clave) => consultaJugadores(cx).where(eq(jugadores.clave, clave));

// Traduce errores de restricciones de PostgreSQL a respuestas HTTP claras
// (Drizzle envuelve el error de pg: el codigo SQLSTATE viene en err.cause)
function responderErrorBD(err, res, datos) {
  const codigo = err.code ?? err.cause?.code;
  if (codigo === '23505') {
    const mensaje = `El dorsal ${datos.dorsal} ya está asignado en esta selección`;
    return res.status(409).json({ ok: false, error: mensaje, errores: { dorsal: mensaje } });
  }
  if (codigo === '23514' || codigo === '23503') {
    return res.status(400).json({ ok: false, error: 'Los datos no cumplen las reglas de la base de datos' });
  }
  return null;
}

// Busca el pais de la seleccion; null si no existe
async function paisDeEquipo(clave) {
  const [fila] = await db.select({ pais: equipo.pais }).from(equipo).where(eq(equipo.clave, clave));
  return fila?.pais ?? null;
}

// GET /api/salud -> comprueba la conexion y con que usuario se consulta
export async function salud(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT current_user AS usuario, current_database() AS base,
              split_part(version(), ' ', 2) AS version_postgres`
    );
    res.json({ ok: true, api: 'plantillas-mundial', ...rows[0] });
  } catch (err) {
    next(err);
  }
}

// GET /api/equipos -> selecciones para el filtro, con su entrenador y numero de jugadores
export async function listarEquipos(req, res, next) {
  try {
    const rows = await db
      .select({
        clave: equipo.clave,
        nombre: equipo.nombre,
        grupo: equipo.grupo,
        pais: pais.nombre,
        entrenador: entrenador.nombre,
        jugadores: sql`count(${jugadores.clave})::int`.mapWith(Number),
      })
      .from(equipo)
      .innerJoin(pais, eq(pais.clave, equipo.pais))
      .innerJoin(entrenador, eq(entrenador.clave, equipo.entrenador))
      .leftJoin(jugadores, eq(jugadores.equipo, equipo.clave))
      .groupBy(equipo.clave, pais.nombre, entrenador.nombre)
      .orderBy(equipo.nombre);
    res.json({ ok: true, total: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/jugadores?equipo=3&posicion=Delantero -> plantilla filtrada
export async function listarJugadores(req, res, next) {
  const { equipo: equipoParam, posicion } = req.query;

  // Validacion de parametros: se responde 400 antes de tocar la base de datos
  if (equipoParam !== undefined && !/^[1-9]\d*$/.test(equipoParam)) {
    return res.status(400).json({
      ok: false,
      error: "El parámetro 'equipo' debe ser un número entero positivo",
    });
  }
  if (posicion !== undefined && !POSICIONES.includes(posicion)) {
    return res.status(400).json({
      ok: false,
      error: `Posición no válida. Valores permitidos: ${POSICIONES.join(', ')}`,
    });
  }

  const claveEquipo = equipoParam !== undefined ? Number(equipoParam) : null;
  try {
    if (claveEquipo !== null) {
      const existe = await db.select({ clave: equipo.clave }).from(equipo).where(eq(equipo.clave, claveEquipo));
      if (existe.length === 0) {
        return res.status(404).json({
          ok: false,
          error: `No existe una selección con la clave ${claveEquipo}`,
        });
      }
    }

    // Drizzle genera una consulta parametrizada: los valores nunca se concatenan al SQL.
    // and() ignora los filtros undefined, asi cada filtro solo se aplica si viene en la URL.
    const rows = await consultaJugadores()
      .where(and(
        claveEquipo !== null ? eq(jugadores.equipo, claveEquipo) : undefined,
        posicion !== undefined ? eq(jugadores.posicion, posicion) : undefined,
      ))
      .orderBy(equipo.nombre, jugadores.dorsal);

    res.json({
      ok: true,
      total: rows.length,
      filtros: { equipo: claveEquipo, posicion: posicion ?? null },
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/jugadores -> alta de un jugador
export async function crearJugador(req, res, next) {
  const { valido, errores, datos } = validarJugador(req.body);
  if (!valido) {
    return res.status(400).json({ ok: false, error: 'Datos inválidos', errores });
  }
  try {
    const pais = await paisDeEquipo(datos.equipo);
    if (!pais) {
      return res.status(400).json({ ok: false, error: 'Datos inválidos', errores: { equipo: 'La selección no existe' } });
    }
    // INSERT ... RETURNING y lectura del jugador completo, en la misma transaccion
    const rows = await conUsuario(req.usuario.usuario, async (tx) => {
      const [nuevo] = await tx.insert(jugadores).values({
        nombre: datos.nombre,
        equipo: datos.equipo,
        pais,
        posicion: datos.posicion,
        dorsal: datos.dorsal,
        ...(datos.valoracion != null && { valoracion: datos.valoracion }), // si no viene: 75 por omision
      }).returning({ clave: jugadores.clave });
      return unJugador(tx, nuevo.clave);
    });
    res.status(201).location(`/api/jugadores/${rows[0].clave}`)
      .json({ ok: true, mensaje: 'Jugador registrado', data: rows[0] });
  } catch (err) {
    if (!responderErrorBD(err, res, datos)) next(err);
  }
}

// Valida el parametro :clave de la URL; responde 400 y devuelve null si no es un entero positivo
export function claveDeRuta(req, res) {
  if (!/^[1-9]\d*$/.test(req.params.clave)) {
    res.status(400).json({ ok: false, error: 'La clave del jugador debe ser un número entero positivo' });
    return null;
  }
  return Number(req.params.clave);
}

// GET /api/jugadores/:clave -> un jugador (para precargar el formulario de edicion)
export async function obtenerJugador(req, res, next) {
  const clave = claveDeRuta(req, res);
  if (clave === null) return;
  try {
    const rows = await unJugador(db, clave);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: `No existe un jugador con la clave ${clave}` });
    }
    res.json({ ok: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/jugadores/:clave -> edicion completa de un jugador
export async function actualizarJugador(req, res, next) {
  const clave = claveDeRuta(req, res);
  if (clave === null) return;
  const { valido, errores, datos } = validarJugador(req.body);
  if (!valido) {
    return res.status(400).json({ ok: false, error: 'Datos inválidos', errores });
  }
  try {
    const pais = await paisDeEquipo(datos.equipo);
    if (!pais) {
      return res.status(400).json({ ok: false, error: 'Datos inválidos', errores: { equipo: 'La selección no existe' } });
    }
    const rows = await conUsuario(req.usuario.usuario, async (tx) => {
      const cambiados = await tx.update(jugadores).set({
        nombre: datos.nombre,
        equipo: datos.equipo,
        pais,
        posicion: datos.posicion,
        dorsal: datos.dorsal,
        ...(datos.valoracion != null && { valoracion: datos.valoracion }), // si no viene, se conserva
      }).where(eq(jugadores.clave, clave)).returning({ clave: jugadores.clave });
      return cambiados.length ? unJugador(tx, clave) : [];
    });
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: `No existe un jugador con la clave ${clave}` });
    }
    res.json({ ok: true, mensaje: 'Jugador actualizado', data: rows[0] });
  } catch (err) {
    if (!responderErrorBD(err, res, datos)) next(err);
  }
}

// DELETE /api/jugadores/:clave -> baja de un jugador
export async function eliminarJugador(req, res, next) {
  const clave = claveDeRuta(req, res);
  if (clave === null) return;
  try {
    // Se lee el jugador antes de borrarlo para devolverlo en la respuesta
    const rows = await conUsuario(req.usuario.usuario, async (tx) => {
      const antes = await unJugador(tx, clave);
      if (antes.length) await tx.delete(jugadores).where(eq(jugadores.clave, clave));
      return antes;
    });
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: `No existe un jugador con la clave ${clave}` });
    }
    res.json({ ok: true, mensaje: 'Jugador dado de baja', data: rows[0] });
  } catch (err) {
    next(err);
  }
}
