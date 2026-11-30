// Pruebas de integracion de la baja (HU04)
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/db/pool.js';

const NOMBRE = 'Prueba Automatizada Baja';
let clave;

before(async () => {
  const res = await request(app).post('/api/jugadores')
    .send({ nombre: NOMBRE, equipo: 2, posicion: 'Defensa', dorsal: 26 });
  clave = res.body.data.clave;
});

after(async () => {
  await pool.query('DELETE FROM jugadores WHERE nombre_jugador = $1', [NOMBRE]); // por si una prueba fallo
  await pool.end();
});

describe('DELETE /api/jugadores/:clave (baja)', () => {
  it('da de baja un jugador existente y responde 200 con sus datos', async () => {
    const res = await request(app).delete(`/api/jugadores/${clave}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.mensaje, 'Jugador dado de baja');
    assert.equal(res.body.data.nombre, NOMBRE);
  });

  it('el jugador ya no existe: GET responde 404', async () => {
    const res = await request(app).get(`/api/jugadores/${clave}`);
    assert.equal(res.status, 404);
  });

  it('ya no aparece en la plantilla de su selección', async () => {
    const res = await request(app).get('/api/jugadores?equipo=2');
    assert.ok(!res.body.data.some((j) => j.clave === clave));
  });

  it('repetir la baja responde 404', async () => {
    const res = await request(app).delete(`/api/jugadores/${clave}`);
    assert.equal(res.status, 404);
  });

  it('una clave no numérica responde 400', async () => {
    const res = await request(app).delete('/api/jugadores/abc');
    assert.equal(res.status, 400);
  });
});
