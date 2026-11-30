import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';

// Nombre y duracion de la cookie de sesion
export const COOKIE = 'pm_sesion';
const DURACION_HORAS = 8;

export function secreto() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error('JWT_SECRET debe definirse con al menos 32 caracteres');
  return s;
}

// La cookie es httpOnly (JavaScript del navegador no puede leerla, lo que frena el robo por XSS),
// SameSite=Strict (el navegador no la envia desde otros sitios: proteccion contra CSRF)
// y Secure en produccion (solo viaja por HTTPS).
export function opcionesCookie() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: DURACION_HORAS * 60 * 60 * 1000,
    path: '/',
  };
}

// El token solo lleva la clave del usuario; rol y permisos se leen de la base en cada peticion
export function firmarToken(clave) {
  return jwt.sign({ sub: String(clave) }, secreto(), { algorithm: 'HS256', expiresIn: `${DURACION_HORAS}h` });
}

export function verificarToken(token) {
  return jwt.verify(token, secreto(), { algorithms: ['HS256'] });
}

// Perfil con rol y permisos efectivos (vista v_permisos_usuario de la migracion 003)
export async function perfilDe(clave) {
  const { rows } = await pool.query(
    `SELECT clave, usuario, nombre, rol, permisos, activo FROM v_permisos_usuario WHERE clave = $1`,
    [clave]
  );
  return rows[0] ?? null;
}
