import rateLimit from 'express-rate-limit';
import { COOKIE, opcionesCookie, perfilDe, verificarToken } from './sesion.js';

// Autenticacion: ¿quien eres? Valida la cookie de sesion y carga el perfil desde PostgreSQL.
// Como el rol se consulta en cada peticion, si un administrador desactiva una cuenta o le cambia
// el rol, el cambio aplica de inmediato aunque el token siga vigente.
export async function autenticar(req, res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Inicia sesión para continuar' });
  }
  let datos;
  try {
    datos = verificarToken(token);
  } catch {
    res.clearCookie(COOKIE, { ...opcionesCookie(), maxAge: undefined });
    return res.status(401).json({ ok: false, error: 'Tu sesión expiró o no es válida. Inicia sesión de nuevo' });
  }
  try {
    const perfil = await perfilDe(Number(datos.sub));
    if (!perfil || !perfil.activo) {
      res.clearCookie(COOKIE, { ...opcionesCookie(), maxAge: undefined });
      return res.status(401).json({ ok: false, error: 'La cuenta ya no está activa' });
    }
    req.usuario = perfil;
    next();
  } catch (err) {
    next(err);
  }
}

// Autorizacion: ¿puedes hacer esto? Compara el permiso que pide la ruta con los permisos del rol.
export function requierePermiso(codigo) {
  return (req, res, next) => {
    if (req.usuario?.permisos.includes(codigo)) return next();
    res.status(403).json({
      ok: false,
      error: `Tu rol (${req.usuario?.rol}) no tiene permiso para esta acción`,
      permiso: codigo,
    });
  };
}

// Variante para recursos que sirven a varias secciones (p. ej. la foto de un jugador se ve en la
// plantilla y en el album): basta con tener cualquiera de los permisos indicados.
export function requiereAlguno(...codigos) {
  return (req, res, next) => {
    if (codigos.some((c) => req.usuario?.permisos.includes(c))) return next();
    res.status(403).json({
      ok: false,
      error: `Tu rol (${req.usuario?.rol}) no tiene permiso para esta acción`,
      permiso: codigos.join(' | '),
    });
  };
}

// Limite de intentos de inicio de sesion por direccion IP (fuerza bruta). Se omite durante las pruebas.
export const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.LIMITE_LOGIN) || 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => Boolean(process.env.NODE_TEST_CONTEXT),
  message: { ok: false, error: 'Demasiados intentos desde esta red. Espera 15 minutos' },
});
