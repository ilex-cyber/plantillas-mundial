// Pruebas del inicio de sesion (autenticacion)
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { contrasenaDe } from './sesion.js';

after(async () => {
  // La prueba de bloqueo deja la cuenta invitado bloqueada: se restablece
  await pool.query(`UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE usuario = 'invitado'`);
  await pool.end();
});

describe('POST /api/auth/login', () => {
  it('con credenciales correctas responde 200 con el perfil y una cookie segura', async () => {
    const res = await request(app).post('/api/auth/login')
      .send({ usuario: 'angel', contrasena: contrasenaDe('administrador') });
    assert.equal(res.status, 200);
    assert.deepEqual(Object.keys(res.body.data).sort(), ['nombre', 'permisos', 'rol', 'usuario']);
    assert.equal(res.body.data.rol, 'administrador');
    const cookie = res.headers['set-cookie'][0];
    assert.match(cookie, /^pm_sesion=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
  });

  it('acepta el usuario sin importar mayúsculas ni espacios', async () => {
    const res = await request(app).post('/api/auth/login')
      .send({ usuario: '  Roberto ', contrasena: contrasenaDe('capturista') });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.usuario, 'roberto');
  });

  it('con contraseña incorrecta responde 401 sin cookie', async () => {
    const res = await request(app).post('/api/auth/login').send({ usuario: 'angel', contrasena: 'incorrecta123' });
    assert.equal(res.status, 401);
    assert.equal(res.body.error, 'Usuario o contraseña incorrectos');
    assert.equal(res.headers['set-cookie'], undefined);
  });

  it('un usuario inexistente recibe el mismo mensaje (no revela qué cuentas existen)', async () => {
    const res = await request(app).post('/api/auth/login').send({ usuario: 'nadie', contrasena: 'loquesea123' });
    assert.equal(res.status, 401);
    assert.equal(res.body.error, 'Usuario o contraseña incorrectos');
  });

  it('responde 400 si faltan datos', async () => {
    const res = await request(app).post('/api/auth/login').send({ usuario: '' });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.errores).sort(), ['contrasena', 'usuario']);
  });

  it('en la base solo se guarda el hash bcrypt, nunca la contraseña', async () => {
    const { rows } = await pool.query(`SELECT hash_contrasena FROM usuarios WHERE usuario = 'angel'`);
    assert.match(rows[0].hash_contrasena, /^\$2[aby]\$12\$/);
    assert.notEqual(rows[0].hash_contrasena, contrasenaDe('administrador'));
  });

  it('bloquea la cuenta tras 5 intentos fallidos (423), aun con la contraseña correcta', async () => {
    for (let i = 0; i < 5; i++) {
      const r = await request(app).post('/api/auth/login').send({ usuario: 'invitado', contrasena: `mal-${i}-xxxx` });
      assert.equal(r.status, 401);
    }
    const res = await request(app).post('/api/auth/login')
      .send({ usuario: 'invitado', contrasena: contrasenaDe('consultor') });
    assert.equal(res.status, 423);
    assert.match(res.body.error, /bloqueada/);
  });
});

describe('Sesión', () => {
  it('sin sesión, la API de jugadores responde 401', async () => {
    const res = await request(app).get('/api/jugadores');
    assert.equal(res.status, 401);
  });

  it('una cookie alterada o firmada con otro secreto responde 401', async () => {
    const falsa = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.firma-falsa';
    const res = await request(app).get('/api/jugadores').set('Cookie', `pm_sesion=${falsa}`);
    assert.equal(res.status, 401);
  });

  it('GET /api/auth/sesion devuelve el usuario y sus permisos; al cerrar sesión deja de tener acceso', async () => {
    const agente = request.agent(app);
    await agente.post('/api/auth/login').send({ usuario: 'roberto', contrasena: contrasenaDe('capturista') });
    const yo = await agente.get('/api/auth/sesion');
    assert.equal(yo.status, 200);
    assert.deepEqual(yo.body.data.permisos, ['juego:jugar', 'jugadores:crear', 'jugadores:editar', 'jugadores:ver']);
    const salida = await agente.post('/api/auth/logout');
    assert.equal(salida.status, 200);
    const despues = await agente.get('/api/jugadores');
    assert.equal(despues.status, 401);
  });

  it('GET /api/salud sigue siendo pública', async () => {
    const res = await request(app).get('/api/salud');
    assert.equal(res.status, 200);
  });
});
