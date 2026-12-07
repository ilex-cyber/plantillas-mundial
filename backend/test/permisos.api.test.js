// Pruebas de autorizacion: cada rol solo puede hacer lo que permiten sus permisos
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { pool } from '../src/db/pool.js';
import { sesionComo } from './sesion.js';

const NOMBRE = 'Prueba Automatizada Permisos';
const DATOS = { nombre: NOMBRE, equipo: 5, posicion: 'Defensa', dorsal: 25 };
let admin, capturista, consultor, clave;

before(async () => {
  admin = await sesionComo('administrador');
  capturista = await sesionComo('capturista');
  consultor = await sesionComo('consultor');
});

after(async () => {
  await pool.query('DELETE FROM jugadores WHERE nombre_jugador = $1', [NOMBRE]);
  await pool.end();
});

describe('Rol consultor (solo jugadores:ver)', () => {
  it('puede consultar selecciones y jugadores', async () => {
    assert.equal((await consultor.get('/api/equipos')).status, 200);
    assert.equal((await consultor.get('/api/jugadores?equipo=3')).status, 200);
  });

  it('no puede registrar, editar ni dar de baja (403)', async () => {
    const alta = await consultor.post('/api/jugadores').send(DATOS);
    assert.equal(alta.status, 403);
    assert.equal(alta.body.permiso, 'jugadores:crear');
    assert.equal((await consultor.put('/api/jugadores/1').send(DATOS)).status, 403);
    assert.equal((await consultor.delete('/api/jugadores/1')).status, 403);
  });

  it('no puede ver los usuarios (403)', async () => {
    assert.equal((await consultor.get('/api/usuarios')).status, 403);
  });
});

describe('Rol capturista (ver, crear y editar)', () => {
  it('puede registrar un jugador (201)', async () => {
    const res = await capturista.post('/api/jugadores').send(DATOS);
    assert.equal(res.status, 201);
    clave = res.body.data.clave;
  });

  it('puede editarlo (200)', async () => {
    const res = await capturista.put(`/api/jugadores/${clave}`).send({ ...DATOS, dorsal: 24 });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.dorsal, 24);
  });

  it('no puede darlo de baja (403) y el jugador sigue existiendo', async () => {
    const res = await capturista.delete(`/api/jugadores/${clave}`);
    assert.equal(res.status, 403);
    assert.equal((await capturista.get(`/api/jugadores/${clave}`)).status, 200);
  });

  // plantillas_app no puede leer la bitacora (minimo privilegio): se consulta con la cuenta propietaria
  it('la bitácora registra a roberto como autor del alta y de la edición',
     { skip: !process.env.DATABASE_URL_ADMIN && 'requiere DATABASE_URL_ADMIN' }, async () => {
    const propietario = new pg.Client({ connectionString: process.env.DATABASE_URL_ADMIN });
    await propietario.connect();
    const { rows } = await propietario.query(
      `SELECT operacion, usuario_app FROM bitacora
        WHERE tabla = 'jugadores' AND clave_registro = $1 ORDER BY id_bitacora`, [String(clave)]);
    await propietario.end();
    assert.deepEqual(rows, [
      { operacion: 'INSERT', usuario_app: 'roberto' },
      { operacion: 'UPDATE', usuario_app: 'roberto' },
    ]);
  });
});

describe('Rol administrador (todos los permisos)', () => {
  it('puede dar de baja (200)', async () => {
    const res = await admin.delete(`/api/jugadores/${clave}`);
    assert.equal(res.status, 200);
  });

  it('puede ver los usuarios, sin hashes de contraseña', async () => {
    const res = await admin.get('/api/usuarios');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((u) => u.rol), ['administrador', 'capturista', 'consultor']);
    assert.ok(res.body.data.every((u) => !('hash_contrasena' in u)));
  });

  it('puede ver la matriz de roles y permisos', async () => {
    const res = await admin.get('/api/roles');
    assert.equal(res.status, 200);
    const consultorRol = res.body.data.roles.find((r) => r.nombre === 'consultor');
    assert.deepEqual(consultorRol.permisos, ['jugadores:ver', 'juego:jugar']);
    assert.equal(res.body.data.permisos.filter((p) => p.sistema).length, 10);
  });
});
