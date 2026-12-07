// Pruebas del album: sobres, canje de repetidas y plantillas propias de cada usuario
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/db/pool.js';
import { sesionComo, sesionDe } from './sesion.js';
import { armarSobre, SOBRES_DIARIOS, CARTAS_POR_SOBRE } from '../src/controllers/juego.controller.js';

const CUENTAS = ['prueba.juego1', 'prueba.juego2', 'prueba.sinjuego'];
const CONTRASENA = 'Prueba-Juego-2026';
const ROL_SIN_JUEGO = 'prueba_sinjuego';
let jugador1, jugador2, sinJuego, clave1, cartas = [];

before(async () => {
  const admin = await sesionComo('administrador');
  await admin.post('/api/roles').send({ nombre: ROL_SIN_JUEGO, descripcion: 'Sin juego', permisos: ['jugadores:ver'] });
  for (const [i, usuario] of CUENTAS.entries()) {
    const res = await admin.post('/api/usuarios').send({
      usuario, nombre: `Prueba Juego ${i + 1}`, contrasena: CONTRASENA, rol: i === 2 ? ROL_SIN_JUEGO : 'consultor',
    });
    assert.equal(res.status, 201, res.body.error);
  }
  jugador1 = await sesionDe(CUENTAS[0], CONTRASENA);
  jugador2 = await sesionDe(CUENTAS[1], CONTRASENA);
  sinJuego = await sesionDe(CUENTAS[2], CONTRASENA);
});

after(async () => {
  await pool.query('DELETE FROM usuarios WHERE usuario = ANY($1)', [CUENTAS]);  // borra en cascada su album
  await pool.query('DELETE FROM roles WHERE nombre = $1', [ROL_SIN_JUEGO]);
  await pool.end();
});

describe('armarSobre (reglas de cada sobre)', () => {
  const catalogo = [
    ...Array.from({ length: 20 }, (_, i) => ({ clave: i + 1, rareza: 'bronce' })),
    ...Array.from({ length: 10 }, (_, i) => ({ clave: i + 21, rareza: 'plata' })),
    { clave: 31, rareza: 'oro' }, { clave: 32, rareza: 'leyenda' },
  ];
  it('trae 5 jugadores distintos y el último es plata o mejor', () => {
    for (let n = 0; n < 200; n++) {
      const sobre = armarSobre(catalogo);
      assert.equal(sobre.length, CARTAS_POR_SOBRE);
      assert.equal(new Set(sobre).size, CARTAS_POR_SOBRE);
      assert.notEqual(catalogo.find((j) => j.clave === sobre.at(-1)).rareza, 'bronce');
    }
  });
});

describe('Sobres', () => {
  it('sin el permiso juego:jugar responde 403', async () => {
    const res = await sinJuego.get('/api/juego/estado');
    assert.equal(res.status, 403);
    assert.equal(res.body.permiso, 'juego:jugar');
  });

  it('una cuenta nueva empieza con los sobres del día más 2 de bienvenida', async () => {
    const res = await jugador1.get('/api/juego/estado');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.sobres, { diarios: SOBRES_DIARIOS, extra: 2, total: SOBRES_DIARIOS + 2, por_dia: SOBRES_DIARIOS });
    assert.equal(res.body.data.album.distintas, 0);
  });

  it('abre todos sus sobres (201) y cada carta queda en el álbum', async () => {
    for (let i = 0; i < SOBRES_DIARIOS + 2; i++) {
      const res = await jugador1.post('/api/juego/sobres');
      assert.equal(res.status, 201);
      assert.equal(res.body.data.cartas.length, CARTAS_POR_SOBRE);
      assert.equal(res.body.data.tipo, i < SOBRES_DIARIOS ? 'diario' : 'extra');
      cartas.push(...res.body.data.cartas.map((c) => c.clave));
    }
    const album = await jugador1.get('/api/juego/album');
    const tengo = album.body.data.filter((j) => j.cantidad > 0).map((j) => j.clave);
    assert.deepEqual(new Set(tengo), new Set(cartas));
    const copias = album.body.data.reduce((s, j) => s + j.cantidad, 0);
    assert.equal(copias, cartas.length);
  });

  it('sin sobres disponibles responde 409', async () => {
    const res = await jugador1.post('/api/juego/sobres');
    assert.equal(res.status, 409);
  });

  it('el álbum de cada usuario es independiente', async () => {
    const res = await jugador2.get('/api/juego/estado');
    assert.equal(res.body.data.album.distintas, 0);
  });
});

describe('Canje de repetidas', () => {
  it('con menos de 5 repetidas responde 409', async () => {
    assert.equal((await jugador2.post('/api/juego/canje')).status, 409);
  });

  it('5 repetidas se cambian por 1 sobre extra', async () => {
    const { rows } = await pool.query('SELECT clave FROM usuarios WHERE usuario = $1', [CUENTAS[0]]);
    await pool.query('UPDATE coleccion SET cantidad = cantidad + 5 WHERE usuario = $1 AND jugador = $2',
      [rows[0].clave, cartas[0]]);
    const antes = (await jugador1.get('/api/juego/estado')).body.data;
    const res = await jugador1.post('/api/juego/canje');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.estado.sobres.extra, antes.sobres.extra + 1);
    assert.equal(res.body.data.estado.album.repetidas, antes.album.repetidas - 5);
    assert.equal((await jugador1.post('/api/juego/sobres')).status, 201);
  });
});

describe('Plantillas propias', () => {
  it('crea una plantilla con jugadores de su álbum (201)', async () => {
    const res = await jugador1.post('/api/juego/plantillas').send({
      nombre: 'Mi once ideal', formacion: '4-3-3', puestos: [{ puesto: 9, jugador: cartas[0] }, { puesto: 10, jugador: cartas[1] }],
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.puestos.length, 2);
    clave1 = res.body.data.clave;
  });

  it('no permite alinear jugadores que no tiene (400)', async () => {
    const album = (await jugador1.get('/api/juego/album')).body.data;
    const falta = album.find((j) => j.cantidad === 0);
    const res = await jugador1.post('/api/juego/plantillas').send({
      nombre: 'Con prestado', formacion: '4-4-2', puestos: [{ puesto: 0, jugador: falta.clave }],
    });
    assert.equal(res.status, 400);
  });

  it('valida formación, puestos y jugadores repetidos (400)', async () => {
    const base = { nombre: 'Prueba', formacion: '4-3-3', puestos: [] };
    assert.equal((await jugador1.post('/api/juego/plantillas').send({ ...base, formacion: '1-1-8' })).status, 400);
    assert.equal((await jugador1.post('/api/juego/plantillas').send({ ...base, puestos: [{ puesto: 11, jugador: cartas[0] }] })).status, 400);
    const repetido = [{ puesto: 1, jugador: cartas[0] }, { puesto: 2, jugador: cartas[0] }];
    assert.equal((await jugador1.post('/api/juego/plantillas').send({ ...base, puestos: repetido })).status, 400);
  });

  it('responde 409 si repite el nombre de otra de sus plantillas', async () => {
    const res = await jugador1.post('/api/juego/plantillas').send({ nombre: 'Mi once ideal', formacion: '4-4-2', puestos: [] });
    assert.equal(res.status, 409);
  });

  it('edita la plantilla (200)', async () => {
    const res = await jugador1.put(`/api/juego/plantillas/${clave1}`).send({
      nombre: 'Mi once titular', formacion: '3-5-2', puestos: [{ puesto: 0, jugador: cartas[2] }],
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.formacion, '3-5-2');
    assert.deepEqual(res.body.data.puestos, [{ puesto: 0, jugador: cartas[2] }]);
  });

  it('otro usuario no ve, edita ni elimina la plantilla ajena (404)', async () => {
    assert.equal((await jugador2.get('/api/juego/plantillas')).body.total, 0);
    assert.equal((await jugador2.put(`/api/juego/plantillas/${clave1}`).send({ nombre: 'Robada', formacion: '4-3-3', puestos: [] })).status, 404);
    assert.equal((await jugador2.delete(`/api/juego/plantillas/${clave1}`)).status, 404);
  });

  it('elimina la plantilla (200)', async () => {
    assert.equal((await jugador1.delete(`/api/juego/plantillas/${clave1}`)).status, 200);
    assert.equal((await jugador1.get('/api/juego/plantillas')).body.total, 0);
  });
});
