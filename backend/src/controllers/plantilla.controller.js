import { pool } from '../db/pool.js';

const POSICIONES = ['Portero', 'Defensa', 'Mediocampista', 'Delantero'];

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
      `SELECT j.clave, j.nombre_jugador AS nombre, j.posicion, j.dorsal,
              e.clave AS equipo_clave, e.nom_equipo AS equipo
         FROM jugadores j
         JOIN equipo e ON e.clave = j.equipo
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
