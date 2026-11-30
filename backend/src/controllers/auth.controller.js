import bcrypt from 'bcryptjs';
import { pool } from '../db/pool.js';
import { COOKIE, firmarToken, opcionesCookie, perfilDe } from '../auth/sesion.js';

const MAX_INTENTOS = 5;      // intentos fallidos seguidos antes de bloquear la cuenta
const MINUTOS_BLOQUEO = 15;
const ERROR_CREDENCIALES = 'Usuario o contraseña incorrectos';
// Hash de relleno: si el usuario no existe se compara igual contra algo, para que la respuesta
// tarde lo mismo y no revele que cuentas existen.
const HASH_RELLENO = bcrypt.hashSync('cuenta-inexistente', 10);

// POST /api/auth/login
export async function iniciarSesion(req, res, next) {
  const usuario = typeof req.body?.usuario === 'string' ? req.body.usuario.trim().toLowerCase() : '';
  const contrasena = typeof req.body?.contrasena === 'string' ? req.body.contrasena : '';
  const errores = {};
  if (!usuario) errores.usuario = 'Escribe tu usuario';
  if (!contrasena) errores.contrasena = 'Escribe tu contraseña';
  if (Object.keys(errores).length) {
    return res.status(400).json({ ok: false, error: 'Faltan datos para iniciar sesión', errores });
  }

  try {
    const { rows } = await pool.query(
      `SELECT clave, hash_contrasena, activo, bloqueado_hasta FROM usuarios WHERE usuario = $1`,
      [usuario]
    );
    const cuenta = rows[0];

    if (cuenta?.bloqueado_hasta && new Date(cuenta.bloqueado_hasta) > new Date()) {
      const minutos = Math.ceil((new Date(cuenta.bloqueado_hasta) - Date.now()) / 60000);
      return res.status(423).json({
        ok: false,
        error: `Cuenta bloqueada por intentos fallidos. Intenta de nuevo en ${minutos} min`,
      });
    }

    const correcta = await bcrypt.compare(contrasena, cuenta?.hash_contrasena ?? HASH_RELLENO);
    if (!cuenta || !correcta || !cuenta.activo) {
      if (cuenta && !correcta) {
        // Cuenta los fallos seguidos; al llegar al maximo bloquea la cuenta unos minutos.
        // Si un bloqueo anterior ya vencio, el conteo empieza de nuevo.
        await pool.query(
          `UPDATE usuarios
              SET intentos_fallidos = CASE WHEN bloqueado_hasta IS NOT NULL THEN 1 ELSE intentos_fallidos + 1 END,
                  bloqueado_hasta = CASE
                    WHEN bloqueado_hasta IS NULL AND intentos_fallidos + 1 >= $2
                    THEN now() + make_interval(mins => $3) END
            WHERE clave = $1`,
          [cuenta.clave, MAX_INTENTOS, MINUTOS_BLOQUEO]
        );
      }
      return res.status(401).json({ ok: false, error: ERROR_CREDENCIALES });
    }

    await pool.query(
      `UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL, ultimo_acceso = now() WHERE clave = $1`,
      [cuenta.clave]
    );
    const perfil = await perfilDe(cuenta.clave);
    res.cookie(COOKIE, firmarToken(cuenta.clave), opcionesCookie());
    res.json({ ok: true, mensaje: 'Sesión iniciada', data: publico(perfil) });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/sesion -> quien soy, con mi rol y mis permisos (React decide que botones mostrar)
export function sesionActual(req, res) {
  res.json({ ok: true, data: publico(req.usuario) });
}

// POST /api/auth/logout
export function cerrarSesion(req, res) {
  res.clearCookie(COOKIE, { ...opcionesCookie(), maxAge: undefined });
  res.json({ ok: true, mensaje: 'Sesión cerrada' });
}

function publico({ usuario, nombre, rol, permisos }) {
  return { usuario, nombre, rol, permisos };
}
