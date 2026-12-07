import bcrypt from 'bcryptjs';
import { pool, comoUsuario } from '../db/pool.js';

const COSTO_BCRYPT = 12;
const PATRON_USUARIO = /^[a-z0-9._-]{3,30}$/;
const PATRON_ROL = /^[a-z][a-z0-9_-]{2,19}$/;
const PATRON_PERMISO = /^[a-z]+:[a-z]+$/;

const texto = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

function claveDe(req, res, que) {
  if (!/^[1-9]\d*$/.test(req.params.clave)) {
    res.status(400).json({ ok: false, error: `La clave del ${que} debe ser un número entero positivo` });
    return null;
  }
  return Number(req.params.clave);
}

const conflicto = (res, error, errores) => res.status(409).json({ ok: false, error, ...(errores && { errores }) });
const invalido = (res, errores) => res.status(400).json({ ok: false, error: 'Datos inválidos', errores });

// ======================= Usuarios =======================

// GET /api/usuarios -> cuentas con su rol, permisos y ultimo acceso (nunca el hash)
export async function listarUsuarios(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT v.clave, v.usuario, v.nombre, v.rol, v.permisos, v.activo, u.ultimo_acceso, u.creado,
              (u.bloqueado_hasta IS NOT NULL AND u.bloqueado_hasta > now()) AS bloqueado
         FROM v_permisos_usuario v JOIN usuarios u ON u.clave = v.clave
        ORDER BY v.clave`
    );
    res.json({ ok: true, total: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
}

// Valida los datos de una cuenta. En la edicion la contrasena es opcional (vacia = no cambia).
function validarUsuario(entrada = {}, { edicion = false } = {}) {
  const errores = {};
  const usuario = texto(entrada.usuario).toLowerCase();
  const nombre = texto(entrada.nombre);
  const rol = texto(entrada.rol);
  const contrasena = typeof entrada.contrasena === 'string' ? entrada.contrasena : '';
  if (!PATRON_USUARIO.test(usuario)) {
    errores.usuario = 'De 3 a 30 caracteres: minúsculas, números, punto, guion o guion bajo';
  }
  if (nombre.length < 3 || nombre.length > 80) errores.nombre = 'El nombre debe tener entre 3 y 80 caracteres';
  if (!rol) errores.rol = 'Elige un rol';
  if (!(edicion && contrasena === '') && (contrasena.length < 10 || contrasena.length > 72)) {
    errores.contrasena = 'La contraseña debe tener entre 10 y 72 caracteres';
  }
  const activo = entrada.activo === undefined ? true : entrada.activo === true;
  return { valido: Object.keys(errores).length === 0, errores, datos: { usuario, nombre, rol, contrasena, activo } };
}

async function claveDeRol(cliente, nombre) {
  const { rows } = await cliente.query('SELECT clave FROM roles WHERE nombre = $1', [nombre]);
  return rows[0]?.clave ?? null;
}

// ¿Quedaria al menos un administrador activo si esta cuenta deja de serlo?
async function quedaOtroAdministrador(cliente, claveUsuario) {
  const { rows } = await cliente.query(
    `SELECT count(*)::int AS n FROM usuarios u JOIN roles r ON r.clave = u.rol
      WHERE r.nombre = 'administrador' AND u.activo AND u.clave <> $1`, [claveUsuario]);
  return rows[0].n > 0;
}

const SELECT_USUARIO = `SELECT v.clave, v.usuario, v.nombre, v.rol, v.permisos, v.activo, u.ultimo_acceso, u.creado,
                               (u.bloqueado_hasta IS NOT NULL AND u.bloqueado_hasta > now()) AS bloqueado
                          FROM v_permisos_usuario v JOIN usuarios u ON u.clave = v.clave WHERE v.clave = $1`;

// POST /api/usuarios
export async function crearUsuario(req, res, next) {
  const { valido, errores, datos } = validarUsuario(req.body);
  if (!valido) return invalido(res, errores);
  try {
    const rol = await claveDeRol(pool, datos.rol);
    if (!rol) return invalido(res, { rol: 'Ese rol no existe' });
    const hash = await bcrypt.hash(datos.contrasena, COSTO_BCRYPT);  // solo se guarda el hash
    const creado = await comoUsuario(req.usuario.usuario, async (c) => {
      const { rows } = await c.query(
        `INSERT INTO usuarios (usuario, nombre, hash_contrasena, rol, activo)
         VALUES ($1, $2, $3, $4, $5) RETURNING clave`,
        [datos.usuario, datos.nombre, hash, rol, datos.activo]);
      return (await c.query(SELECT_USUARIO, [rows[0].clave])).rows[0];
    });
    res.status(201).location(`/api/usuarios/${creado.clave}`)
      .json({ ok: true, mensaje: `Cuenta creada: ${creado.usuario}`, data: creado });
  } catch (err) {
    if (err.code === '23505') return conflicto(res, 'Ese usuario ya existe', { usuario: 'Ese usuario ya existe' });
    next(err);
  }
}

// PUT /api/usuarios/:clave
export async function actualizarUsuario(req, res, next) {
  const clave = claveDe(req, res, 'usuario');
  if (clave === null) return;
  const { valido, errores, datos } = validarUsuario(req.body, { edicion: true });
  if (!valido) return invalido(res, errores);
  try {
    const rol = await claveDeRol(pool, datos.rol);
    if (!rol) return invalido(res, { rol: 'Ese rol no existe' });
    const actual = (await pool.query(
      `SELECT u.clave, r.nombre AS rol FROM usuarios u JOIN roles r ON r.clave = u.rol WHERE u.clave = $1`, [clave])).rows[0];
    if (!actual) return res.status(404).json({ ok: false, error: `No existe un usuario con la clave ${clave}` });

    // Protecciones: nadie se quita a si mismo el acceso, y siempre queda un administrador activo
    const esUnoMismo = clave === req.usuario.clave;
    if (esUnoMismo && (datos.rol !== actual.rol || !datos.activo)) {
      return conflicto(res, 'No puedes cambiar tu propio rol ni desactivar tu propia cuenta');
    }
    if (actual.rol === 'administrador' && (datos.rol !== 'administrador' || !datos.activo)
        && !(await quedaOtroAdministrador(pool, clave))) {
      return conflicto(res, 'Debe quedar al menos un administrador activo');
    }

    const hash = datos.contrasena ? await bcrypt.hash(datos.contrasena, COSTO_BCRYPT) : null;
    const actualizado = await comoUsuario(req.usuario.usuario, async (c) => {
      await c.query(
        `UPDATE usuarios SET usuario = $2, nombre = $3, rol = $4, activo = $5,
                hash_contrasena = COALESCE($6, hash_contrasena)
          WHERE clave = $1`,
        [clave, datos.usuario, datos.nombre, rol, datos.activo, hash]);
      if (hash) {  // una contrasena nueva tambien desbloquea la cuenta
        await c.query('UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE clave = $1', [clave]);
      }
      return (await c.query(SELECT_USUARIO, [clave])).rows[0];
    });
    res.json({ ok: true, mensaje: `Cuenta actualizada: ${actualizado.usuario}`, data: actualizado });
  } catch (err) {
    if (err.code === '23505') return conflicto(res, 'Ese usuario ya existe', { usuario: 'Ese usuario ya existe' });
    next(err);
  }
}

// DELETE /api/usuarios/:clave
export async function eliminarUsuario(req, res, next) {
  const clave = claveDe(req, res, 'usuario');
  if (clave === null) return;
  if (clave === req.usuario.clave) return conflicto(res, 'No puedes eliminar tu propia cuenta');
  try {
    const actual = (await pool.query(
      `SELECT r.nombre AS rol FROM usuarios u JOIN roles r ON r.clave = u.rol WHERE u.clave = $1`, [clave])).rows[0];
    if (!actual) return res.status(404).json({ ok: false, error: `No existe un usuario con la clave ${clave}` });
    if (actual.rol === 'administrador' && !(await quedaOtroAdministrador(pool, clave))) {
      return conflicto(res, 'Debe quedar al menos un administrador activo');
    }
    const { rows } = await comoUsuario(req.usuario.usuario, (c) => c.query(
      'DELETE FROM usuarios WHERE clave = $1 RETURNING clave, usuario, nombre', [clave]));
    res.json({ ok: true, mensaje: `Cuenta eliminada: ${rows[0].usuario}`, data: rows[0] });
  } catch (err) {
    next(err);
  }
}

// ======================= Roles y permisos =======================

// GET /api/roles -> matriz de roles y permisos
export async function listarRoles(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT r.clave, r.nombre, r.descripcion, r.sistema,
              (SELECT count(*) FROM usuarios u WHERE u.rol = r.clave)::int AS usuarios,
              COALESCE(array_agg(p.codigo ORDER BY p.clave) FILTER (WHERE p.codigo IS NOT NULL), '{}') AS permisos
         FROM roles r
         LEFT JOIN rol_permiso rp ON rp.rol = r.clave
         LEFT JOIN permisos p ON p.clave = rp.permiso
        GROUP BY r.clave ORDER BY r.clave`
    );
    const permisos = await pool.query('SELECT clave, codigo, descripcion, sistema FROM permisos ORDER BY clave');
    res.json({ ok: true, data: { roles: rows, permisos: permisos.rows } });
  } catch (err) {
    next(err);
  }
}

function validarRol(entrada = {}) {
  const errores = {};
  const nombre = texto(entrada.nombre).toLowerCase();
  const descripcion = texto(entrada.descripcion);
  const permisos = Array.isArray(entrada.permisos) ? [...new Set(entrada.permisos.filter((p) => typeof p === 'string'))] : null;
  if (!PATRON_ROL.test(nombre)) errores.nombre = 'De 3 a 20 caracteres: minúsculas, números, guion o guion bajo';
  if (descripcion.length > 200) errores.descripcion = 'La descripción admite hasta 200 caracteres';
  if (!permisos) errores.permisos = 'Indica la lista de permisos del rol';
  return { valido: Object.keys(errores).length === 0, errores, datos: { nombre, descripcion, permisos: permisos ?? [] } };
}

async function asignarPermisos(c, rol, codigos) {
  await c.query('DELETE FROM rol_permiso WHERE rol = $1', [rol]);
  await c.query(
    `INSERT INTO rol_permiso (rol, permiso) SELECT $1, clave FROM permisos WHERE codigo = ANY($2)`, [rol, codigos]);
}

async function codigosInexistentes(codigos) {
  const { rows } = await pool.query('SELECT codigo FROM permisos WHERE codigo = ANY($1)', [codigos]);
  const existen = new Set(rows.map((r) => r.codigo));
  return codigos.filter((c) => !existen.has(c));
}

// POST /api/roles
export async function crearRol(req, res, next) {
  const { valido, errores, datos } = validarRol(req.body);
  if (!valido) return invalido(res, errores);
  try {
    const faltan = await codigosInexistentes(datos.permisos);
    if (faltan.length) return invalido(res, { permisos: `No existen: ${faltan.join(', ')}` });
    const rol = await comoUsuario(req.usuario.usuario, async (c) => {
      const { rows } = await c.query(
        'INSERT INTO roles (nombre, descripcion) VALUES ($1, $2) RETURNING clave, nombre', [datos.nombre, datos.descripcion]);
      await asignarPermisos(c, rows[0].clave, datos.permisos);
      return rows[0];
    });
    res.status(201).json({ ok: true, mensaje: `Rol creado: ${rol.nombre}`, data: { ...rol, ...datos } });
  } catch (err) {
    if (err.code === '23505') return conflicto(res, 'Ya existe un rol con ese nombre', { nombre: 'Ya existe un rol con ese nombre' });
    next(err);
  }
}

// PUT /api/roles/:clave
export async function actualizarRol(req, res, next) {
  const clave = claveDe(req, res, 'rol');
  if (clave === null) return;
  const { valido, errores, datos } = validarRol(req.body);
  if (!valido) return invalido(res, errores);
  try {
    const actual = (await pool.query('SELECT nombre, sistema FROM roles WHERE clave = $1', [clave])).rows[0];
    if (!actual) return res.status(404).json({ ok: false, error: `No existe un rol con la clave ${clave}` });
    if (actual.sistema) {
      // El rol de sistema conserva su nombre y todos los permisos: asi nunca se pierde el control total
      const { rows } = await pool.query('SELECT codigo FROM permisos');
      const todos = rows.every((r) => datos.permisos.includes(r.codigo));
      if (datos.nombre !== actual.nombre || !todos) {
        return conflicto(res, `El rol ${actual.nombre} es de sistema: conserva su nombre y todos los permisos`);
      }
    }
    const faltan = await codigosInexistentes(datos.permisos);
    if (faltan.length) return invalido(res, { permisos: `No existen: ${faltan.join(', ')}` });
    await comoUsuario(req.usuario.usuario, async (c) => {
      await c.query('UPDATE roles SET nombre = $2, descripcion = $3 WHERE clave = $1', [clave, datos.nombre, datos.descripcion]);
      await asignarPermisos(c, clave, datos.permisos);
    });
    res.json({ ok: true, mensaje: `Rol actualizado: ${datos.nombre}`, data: { clave, ...datos } });
  } catch (err) {
    if (err.code === '23505') return conflicto(res, 'Ya existe un rol con ese nombre', { nombre: 'Ya existe un rol con ese nombre' });
    next(err);
  }
}

// DELETE /api/roles/:clave
export async function eliminarRol(req, res, next) {
  const clave = claveDe(req, res, 'rol');
  if (clave === null) return;
  try {
    const { rows } = await pool.query(
      `SELECT r.nombre, r.sistema, (SELECT count(*) FROM usuarios u WHERE u.rol = r.clave)::int AS usuarios
         FROM roles r WHERE r.clave = $1`, [clave]);
    const rol = rows[0];
    if (!rol) return res.status(404).json({ ok: false, error: `No existe un rol con la clave ${clave}` });
    if (rol.sistema) return conflicto(res, `El rol ${rol.nombre} es de sistema y no se puede eliminar`);
    if (rol.usuarios > 0) {
      return conflicto(res, `El rol ${rol.nombre} tiene ${rol.usuarios} cuenta(s). Asígnales otro rol antes de eliminarlo`);
    }
    await comoUsuario(req.usuario.usuario, (c) => c.query('DELETE FROM roles WHERE clave = $1', [clave]));
    res.json({ ok: true, mensaje: `Rol eliminado: ${rol.nombre}`, data: { clave, nombre: rol.nombre } });
  } catch (err) {
    next(err);
  }
}

function validarPermiso(entrada = {}) {
  const errores = {};
  const codigo = texto(entrada.codigo).toLowerCase();
  const descripcion = texto(entrada.descripcion);
  if (!PATRON_PERMISO.test(codigo) || codigo.length > 40) errores.codigo = 'Formato recurso:accion, solo letras minúsculas (ej. reportes:ver)';
  if (descripcion.length < 3 || descripcion.length > 200) errores.descripcion = 'La descripción debe tener entre 3 y 200 caracteres';
  return { valido: Object.keys(errores).length === 0, errores, datos: { codigo, descripcion } };
}

// POST /api/permisos -> el rol de sistema (administrador) lo recibe automaticamente
export async function crearPermiso(req, res, next) {
  const { valido, errores, datos } = validarPermiso(req.body);
  if (!valido) return invalido(res, errores);
  try {
    const permiso = await comoUsuario(req.usuario.usuario, async (c) => {
      const { rows } = await c.query(
        'INSERT INTO permisos (codigo, descripcion) VALUES ($1, $2) RETURNING clave, codigo, descripcion, sistema',
        [datos.codigo, datos.descripcion]);
      await c.query('INSERT INTO rol_permiso (rol, permiso) SELECT clave, $1 FROM roles WHERE sistema', [rows[0].clave]);
      return rows[0];
    });
    res.status(201).json({ ok: true, mensaje: `Permiso creado: ${permiso.codigo}`, data: permiso });
  } catch (err) {
    if (err.code === '23505') return conflicto(res, 'Ese permiso ya existe', { codigo: 'Ese permiso ya existe' });
    next(err);
  }
}

// PUT /api/permisos/:clave -> en los de sistema solo cambia la descripcion (la API depende del codigo)
export async function actualizarPermiso(req, res, next) {
  const clave = claveDe(req, res, 'permiso');
  if (clave === null) return;
  const { valido, errores, datos } = validarPermiso(req.body);
  if (!valido) return invalido(res, errores);
  try {
    const actual = (await pool.query('SELECT codigo, sistema FROM permisos WHERE clave = $1', [clave])).rows[0];
    if (!actual) return res.status(404).json({ ok: false, error: `No existe un permiso con la clave ${clave}` });
    if (actual.sistema && datos.codigo !== actual.codigo) {
      return conflicto(res, `${actual.codigo} es un permiso de sistema: la API lo revisa por su código, solo puedes cambiar la descripción`);
    }
    const { rows } = await comoUsuario(req.usuario.usuario, (c) => c.query(
      'UPDATE permisos SET codigo = $2, descripcion = $3 WHERE clave = $1 RETURNING clave, codigo, descripcion, sistema',
      [clave, datos.codigo, datos.descripcion]));
    res.json({ ok: true, mensaje: `Permiso actualizado: ${rows[0].codigo}`, data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return conflicto(res, 'Ese permiso ya existe', { codigo: 'Ese permiso ya existe' });
    next(err);
  }
}

// DELETE /api/permisos/:clave
export async function eliminarPermiso(req, res, next) {
  const clave = claveDe(req, res, 'permiso');
  if (clave === null) return;
  try {
    const actual = (await pool.query('SELECT codigo, sistema FROM permisos WHERE clave = $1', [clave])).rows[0];
    if (!actual) return res.status(404).json({ ok: false, error: `No existe un permiso con la clave ${clave}` });
    if (actual.sistema) return conflicto(res, `${actual.codigo} es un permiso de sistema y no se puede eliminar`);
    await comoUsuario(req.usuario.usuario, (c) => c.query('DELETE FROM permisos WHERE clave = $1', [clave]));
    res.json({ ok: true, mensaje: `Permiso eliminado: ${actual.codigo}`, data: { clave, codigo: actual.codigo } });
  } catch (err) {
    next(err);
  }
}
