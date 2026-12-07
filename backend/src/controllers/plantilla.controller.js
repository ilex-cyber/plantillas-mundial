import { pool, comoUsuario } from '../db/pool.js';
import { validarJugador, POSICIONES } from '../validaciones/jugador.js';

// Devuelve el jugador con el nombre de su seleccion (forma comun para todas las respuestas)
// foto: version de la foto subida (marca de tiempo) o null si el jugador usa su avatar ilustrado
export const COLUMNAS = `j.clave, j.nombre_jugador AS nombre, j.posicion, j.dorsal,
                  e.clave AS equipo_clave, e.nom_equipo AS equipo, e.pais,
                  j.valoracion, j.rareza,
                  (extract(epoch FROM f.actualizada) * 1000)::bigint AS foto`;
export const SELECT_JUGADOR = `SELECT ${COLUMNAS}
                          FROM jugadores j JOIN equipo e ON e.clave = j.equipo
                          LEFT JOIN jugador_foto f ON f.jugador = j.clave`;

// Las filas que escribe un INSERT/UPDATE/DELETE dentro de WITH no son visibles al volver a leer
// la tabla en la misma sentencia; por eso se toman del RETURNING (CTE "nuevo") y solo se une equipo.
const DESDE_CTE = `SELECT ${COLUMNAS.replaceAll('j.', 'n.')}
                     FROM nuevo n JOIN equipo e ON e.clave = n.equipo
                     LEFT JOIN jugador_foto f ON f.jugador = n.clave`;

// Traduce errores de restricciones de PostgreSQL a respuestas HTTP claras
function responderErrorBD(err, res, datos) {
  if (err.code === '23505') {
    const mensaje = `El dorsal ${datos.dorsal} ya está asignado en esta selección`;
    return res.status(409).json({ ok: false, error: mensaje, errores: { dorsal: mensaje } });
  }
  if (err.code === '23514' || err.code === '23503') {
    return res.status(400).json({ ok: false, error: 'Los datos no cumplen las reglas de la base de datos' });
  }
  return null;
}

// Busca el pais de la seleccion; null si no existe
async function paisDeEquipo(clave) {
  const { rows } = await pool.query('SELECT pais FROM equipo WHERE clave = $1', [clave]);
  return rows[0]?.pais ?? null;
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
    const { rows } = await pool.query(
      `SELECT e.clave, e.nom_equipo AS nombre, e.grupo, p.nom_p AS pais,
              en.nombre AS entrenador, COUNT(j.clave)::int AS jugadores
         FROM equipo e
         JOIN pais p        ON p.cla_pa = e.pais
         JOIN entrenador en ON en.clave = e.entrenador
         LEFT JOIN jugadores j ON j.equipo = e.clave
        GROUP BY e.clave, p.nom_p, en.nombre
        ORDER BY e.nom_equipo`
    );
    res.json({ ok: true, total: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/jugadores?equipo=3&posicion=Delantero -> plantilla filtrada
export async function listarJugadores(req, res, next) {
  const { equipo, posicion } = req.query;

  // Validacion de parametros: se responde 400 antes de tocar la base de datos
  if (equipo !== undefined && !/^[1-9]\d*$/.test(equipo)) {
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

  const claveEquipo = equipo !== undefined ? Number(equipo) : null;
  try {
    if (claveEquipo !== null) {
      const existe = await pool.query('SELECT 1 FROM equipo WHERE clave = $1', [claveEquipo]);
      if (existe.rowCount === 0) {
        return res.status(404).json({
          ok: false,
          error: `No existe una selección con la clave ${claveEquipo}`,
        });
      }
    }

    // Consulta parametrizada ($1, $2): los valores nunca se concatenan al SQL
    const { rows } = await pool.query(
      `${SELECT_JUGADOR}
        WHERE ($1::int  IS NULL OR j.equipo   = $1)
          AND ($2::text IS NULL OR j.posicion = $2)
        ORDER BY e.nom_equipo, j.dorsal`,
      [claveEquipo, posicion ?? null]
    );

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
    const { rows } = await comoUsuario(req.usuario.usuario, (c) => c.query(
      `WITH nuevo AS (
         INSERT INTO jugadores (nombre_jugador, equipo, pais, posicion, dorsal, valoracion)
         VALUES ($1, $2, $3, $4, $5, COALESCE($6, 75))
         RETURNING clave, nombre_jugador, posicion, dorsal, equipo, valoracion, rareza
       )
       ${DESDE_CTE}`,
      [datos.nombre, datos.equipo, pais, datos.posicion, datos.dorsal, datos.valoracion ?? null]
    ));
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
    const { rows } = await pool.query(`${SELECT_JUGADOR} WHERE j.clave = $1`, [clave]);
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
    const { rows } = await comoUsuario(req.usuario.usuario, (c) => c.query(
      `WITH nuevo AS (
         UPDATE jugadores
            SET nombre_jugador = $1, equipo = $2, pais = $3, posicion = $4, dorsal = $5,
                valoracion = COALESCE($7, valoracion)
          WHERE clave = $6
         RETURNING clave, nombre_jugador, posicion, dorsal, equipo, valoracion, rareza
       )
       ${DESDE_CTE}`,
      [datos.nombre, datos.equipo, pais, datos.posicion, datos.dorsal, clave, datos.valoracion ?? null]
    ));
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
    const { rows } = await comoUsuario(req.usuario.usuario, (c) => c.query(
      `WITH nuevo AS (
         DELETE FROM jugadores WHERE clave = $1
         RETURNING clave, nombre_jugador, posicion, dorsal, equipo, valoracion, rareza
       )
       ${DESDE_CTE}`,
      [clave]
    ));
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: `No existe un jugador con la clave ${clave}` });
    }
    res.json({ ok: true, mensaje: 'Jugador dado de baja', data: rows[0] });
  } catch (err) {
    next(err);
  }
}
