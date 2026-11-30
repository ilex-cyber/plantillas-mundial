// Pruebas de integracion de la edicion (HU03)
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { sesionComo } from './sesion.js';
import { pool } from '../src/db/pool.js';

// Estas pruebas trabajan con la cuenta de administrador, que tiene todos los permisos
let api;

const ORIGINAL = { nombre: 'Prueba Automatizada Edicion', equipo: 1, posicion: 'Defensa', dorsal: 24 };
let clave;

before(async () => {
  api = await sesionComo('administrador');
  const res = await api.post('/api/jugadores').send(ORIGINAL);
  clave = res.body.data.clave;
});

after(async () => {
  await pool.query('DELETE FROM jugadores WHERE nombre_jugador LIKE $1', ['Prueba Automatizada Edici%']);
  await pool.end();
});

describe('GET /api/jugadores/:clave', () => {
  it('devuelve el jugador para precargar el formulario', async () => {
    const res = await api.get(`/api/jugadores/${clave}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.nombre, ORIGINAL.nombre);
  });

  it('responde 404 si el jugador no existe', async () => {
    const res = await api.get('/api/jugadores/999999');
    assert.equal(res.status, 404);
  });
});

describe('PUT /api/jugadores/:clave (edición)', () => {
  it('actualiza los datos y responde 200', async () => {
    const res = await api.put(`/api/jugadores/${clave}`)
      .send({ ...ORIGINAL, nombre: 'Prueba Automatizada Edicion Final', posicion: 'Mediocampista', dorsal: 20 });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.posicion, 'Mediocampista');
    assert.equal(res.body.data.dorsal, 20);
  });

  it('el cambio persiste en PostgreSQL al volver a consultar', async () => {
    const res = await api.get(`/api/jugadores/${clave}`);
    assert.equal(res.body.data.nombre, 'Prueba Automatizada Edicion Final');
    assert.equal(res.body.data.dorsal, 20);
  });

  it('responde 404 si el jugador no existe', async () => {
    const res = await api.put('/api/jugadores/999999').send(ORIGINAL);
    assert.equal(res.status, 404);
  });

  it('responde 400 si la clave no es numérica', async () => {
    const res = await api.put('/api/jugadores/abc').send(ORIGINAL);
    assert.equal(res.status, 400);
  });

  it('responde 400 con los campos inválidos y no modifica el registro', async () => {
    const res = await api.put(`/api/jugadores/${clave}`).send({ ...ORIGINAL, dorsal: 99, nombre: '' });
    assert.equal(res.status, 400);
    assert.ok(res.body.errores.dorsal && res.body.errores.nombre);
    const despues = await api.get(`/api/jugadores/${clave}`);
    assert.equal(despues.body.data.dorsal, 20);
  });

  it('responde 409 si el nuevo dorsal ya lo usa otro jugador de la selección', async () => {
    const res = await api.put(`/api/jugadores/${clave}`).send({ ...ORIGINAL, dorsal: 11 }); // Akram Afif
    assert.equal(res.status, 409);
  });
});
