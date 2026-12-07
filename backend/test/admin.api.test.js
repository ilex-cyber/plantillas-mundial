// Pruebas de la administracion de cuentas, roles y permisos (alta, edicion y baja)
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/db/pool.js';
import { sesionComo, sesionDe } from './sesion.js';

const USUARIO = 'prueba.admin';
const CONTRASENA = 'Prueba-Admin-2026';
const ROL = 'prueba_rol';
const PERMISO = 'reportes:ver';
let admin, capturista, claveUsuario, claveRol, clavePermiso;

before(async () => {
  admin = await sesionComo('administrador');
  capturista = await sesionComo('capturista');
});

after(async () => {
  await pool.query('DELETE FROM usuarios WHERE usuario = $1', [USUARIO]);
  await pool.query('DELETE FROM roles WHERE nombre = $1', [ROL]);
  await pool.query('DELETE FROM permisos WHERE codigo = $1', [PERMISO]);
  await pool.end();
});

describe('Usuarios: alta, edición y baja', () => {
  it('el capturista no puede crear cuentas (403)', async () => {
    const res = await capturista.post('/api/usuarios')
      .send({ usuario: USUARIO, nombre: 'Prueba', contrasena: CONTRASENA, rol: 'consultor' });
    assert.equal(res.status, 403);
    assert.equal(res.body.permiso, 'usuarios:crear');
  });

  it('valida los datos de la cuenta (400)', async () => {
    const res = await admin.post('/api/usuarios').send({ usuario: 'A B', nombre: 'x', contrasena: 'corta', rol: '' });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.errores).sort(), ['contrasena', 'nombre', 'rol', 'usuario']);
  });

  it('el administrador crea una cuenta (201) y nunca recibe el hash', async () => {
    const res = await admin.post('/api/usuarios')
      .send({ usuario: USUARIO, nombre: 'Cuenta de Prueba', contrasena: CONTRASENA, rol: 'consultor' });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.rol, 'consultor');
    assert.ok(!('hash_contrasena' in res.body.data));
    claveUsuario = res.body.data.clave;
  });

  it('la cuenta nueva puede iniciar sesión con su rol', async () => {
    const agente = await sesionDe(USUARIO, CONTRASENA);
    const yo = await agente.get('/api/auth/sesion');
    assert.equal(yo.body.data.rol, 'consultor');
  });

  it('responde 409 si el usuario ya existe', async () => {
    const res = await admin.post('/api/usuarios')
      .send({ usuario: USUARIO, nombre: 'Otra', contrasena: CONTRASENA, rol: 'consultor' });
    assert.equal(res.status, 409);
  });

  it('edita nombre y rol sin cambiar la contraseña', async () => {
    const res = await admin.put(`/api/usuarios/${claveUsuario}`)
      .send({ usuario: USUARIO, nombre: 'Cuenta Editada', rol: 'capturista', activo: true, contrasena: '' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.nombre, 'Cuenta Editada');
    assert.equal(res.body.data.rol, 'capturista');
    await sesionDe(USUARIO, CONTRASENA);  // la contrasena anterior sigue sirviendo
  });

  it('una cuenta desactivada ya no puede entrar', async () => {
    const res = await admin.put(`/api/usuarios/${claveUsuario}`)
      .send({ usuario: USUARIO, nombre: 'Cuenta Editada', rol: 'capturista', activo: false });
    assert.equal(res.status, 200);
    const login = await capturista.post('/api/auth/login').send({ usuario: USUARIO, contrasena: CONTRASENA });
    assert.equal(login.status, 401);
  });

  it('el administrador no puede quitarse su rol, desactivarse ni eliminarse (409)', async () => {
    const yo = (await admin.get('/api/auth/sesion')).body.data;
    const lista = (await admin.get('/api/usuarios')).body.data;
    const mia = lista.find((u) => u.usuario === yo.usuario);
    const cambio = await admin.put(`/api/usuarios/${mia.clave}`)
      .send({ usuario: mia.usuario, nombre: mia.nombre, rol: 'consultor', activo: true });
    assert.equal(cambio.status, 409);
    assert.equal((await admin.delete(`/api/usuarios/${mia.clave}`)).status, 409);
  });

  it('elimina la cuenta (200) y después responde 404', async () => {
    assert.equal((await admin.delete(`/api/usuarios/${claveUsuario}`)).status, 200);
    assert.equal((await admin.delete(`/api/usuarios/${claveUsuario}`)).status, 404);
  });
});

describe('Roles: alta, edición y baja', () => {
  it('crea un rol con sus permisos (201)', async () => {
    const res = await admin.post('/api/roles')
      .send({ nombre: ROL, descripcion: 'Rol de prueba', permisos: ['jugadores:ver'] });
    assert.equal(res.status, 201);
    claveRol = res.body.data.clave;
  });

  it('rechaza permisos que no existen (400)', async () => {
    const res = await admin.put(`/api/roles/${claveRol}`)
      .send({ nombre: ROL, descripcion: 'x', permisos: ['inventado:permiso'] });
    assert.equal(res.status, 400);
  });

  it('cambia los permisos del rol y se reflejan en la matriz', async () => {
    const res = await admin.put(`/api/roles/${claveRol}`)
      .send({ nombre: ROL, descripcion: 'Rol de prueba editado', permisos: ['jugadores:ver', 'juego:jugar'] });
    assert.equal(res.status, 200);
    const matriz = await admin.get('/api/roles');
    const rol = matriz.body.data.roles.find((r) => r.nombre === ROL);
    assert.deepEqual(rol.permisos, ['jugadores:ver', 'juego:jugar']);
  });

  it('el rol administrador es de sistema: no se le quitan permisos ni se elimina (409)', async () => {
    const { roles } = (await admin.get('/api/roles')).body.data;
    const adminRol = roles.find((r) => r.nombre === 'administrador');
    const res = await admin.put(`/api/roles/${adminRol.clave}`)
      .send({ nombre: 'administrador', descripcion: 'x', permisos: ['jugadores:ver'] });
    assert.equal(res.status, 409);
    assert.equal((await admin.delete(`/api/roles/${adminRol.clave}`)).status, 409);
  });

  it('no elimina un rol que tiene cuentas (409)', async () => {
    const { roles } = (await admin.get('/api/roles')).body.data;
    const consultor = roles.find((r) => r.nombre === 'consultor');
    assert.equal((await admin.delete(`/api/roles/${consultor.clave}`)).status, 409);
  });

  it('el capturista no puede gestionar roles (403)', async () => {
    assert.equal((await capturista.delete(`/api/roles/${claveRol}`)).status, 403);
  });

  it('elimina el rol de prueba (200)', async () => {
    assert.equal((await admin.delete(`/api/roles/${claveRol}`)).status, 200);
  });
});

describe('Permisos: alta, edición y baja', () => {
  it('crea un permiso y el administrador lo recibe automáticamente', async () => {
    const res = await admin.post('/api/permisos').send({ codigo: PERMISO, descripcion: 'Consultar reportes' });
    assert.equal(res.status, 201);
    clavePermiso = res.body.data.clave;
    const yo = await admin.get('/api/auth/sesion');
    assert.ok(yo.body.data.permisos.includes(PERMISO));
  });

  it('valida el formato recurso:accion (400)', async () => {
    const res = await admin.post('/api/permisos').send({ codigo: 'Mal Formato', descripcion: 'x' });
    assert.equal(res.status, 400);
  });

  it('edita la descripción (200)', async () => {
    const res = await admin.put(`/api/permisos/${clavePermiso}`).send({ codigo: PERMISO, descripcion: 'Ver reportes' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.descripcion, 'Ver reportes');
  });

  it('un permiso de sistema no cambia de código ni se elimina (409)', async () => {
    const { permisos } = (await admin.get('/api/roles')).body.data;
    const sistema = permisos.find((p) => p.codigo === 'jugadores:ver');
    const res = await admin.put(`/api/permisos/${sistema.clave}`).send({ codigo: 'jugadores:mirar', descripcion: 'x y z' });
    assert.equal(res.status, 409);
    assert.equal((await admin.delete(`/api/permisos/${sistema.clave}`)).status, 409);
  });

  it('elimina el permiso de prueba (200)', async () => {
    assert.equal((await admin.delete(`/api/permisos/${clavePermiso}`)).status, 200);
  });
});
