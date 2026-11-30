import { pool } from '../db/pool.js';

// GET /api/usuarios -> cuentas con su rol, permisos y ultimo acceso (nunca el hash)
export async function listarUsuarios(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT v.usuario, v.nombre, v.rol, v.permisos, v.activo, u.ultimo_acceso
         FROM v_permisos_usuario v JOIN usuarios u ON u.clave = v.clave
        ORDER BY v.clave`
    );
    res.json({ ok: true, total: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/roles -> matriz de roles y permisos
export async function listarRoles(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT r.nombre, r.descripcion,
              COALESCE(array_agg(p.codigo ORDER BY p.clave) FILTER (WHERE p.codigo IS NOT NULL), '{}') AS permisos
         FROM roles r
         LEFT JOIN rol_permiso rp ON rp.rol = r.clave
         LEFT JOIN permisos p ON p.clave = rp.permiso
        GROUP BY r.clave ORDER BY r.clave`
    );
    const permisos = await pool.query('SELECT codigo, descripcion FROM permisos ORDER BY clave');
    res.json({ ok: true, data: { roles: rows, permisos: permisos.rows } });
  } catch (err) {
    next(err);
  }
}
