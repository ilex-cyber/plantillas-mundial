// Pruebas de integracion del alta: peticiones HTTP reales a la app Express contra PostgreSQL
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { sesionComo } from './sesion.js';
import { pool } from '../src/db/pool.js';

// Estas pruebas trabajan con la cuenta de administrador, que tiene todos los permisos
let api;
before(async () => { api = await sesionComo('administrador'); });

const NOMBRE = 'Prueba Automatizada Alta';

after(async () => {
  await pool.query('DELETE FROM jugadores WHERE nombre_jugador = $1', [NOMBRE]); // limpieza
  await pool.end();
});

describe('POST /api/jugadores (alta)', () => {
  it('registra un jugador válido y responde 201 con Location', async () => {
    const res = await api.post('/api/jugadores')
      .send({ nombre: NOMBRE, equipo: 1, posicion: 'Defensa', dorsal: 25 });
    assert.equal(res.status, 201);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.data.nombre, NOMBRE);
    assert.equal(res.body.data.equipo, 'Qatar');
    assert.equal(res.headers.location, `/api/jugadores/${res.body.data.clave}`);
  });

  it('el jugador registrado aparece en la consulta de su selección', async () => {
    const res = await api.get('/api/jugadores?equipo=1');
    assert.ok(res.body.data.some((j) => j.nombre === NOMBRE));
  });

  it('responde 400 con el error de cada campo inválido', async () => {
    const res = await api.post('/api/jugadores')
      .send({ nombre: 'X', equipo: 1, posicion: 'Arquero', dorsal: 40 });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.errores).sort(), ['dorsal', 'nombre', 'posicion']);
  });

  it('responde 409 si el dorsal ya existe en la selección', async () => {
    const res = await api.post('/api/jugadores')
      .send({ nombre: 'Dorsal Repetido', equipo: 3, posicion: 'Delantero', dorsal: 10 });
    assert.equal(res.status, 409);
    assert.match(res.body.errores.dorsal, /ya está asignado/);
  });

  it('responde 400 si la selección no existe', async () => {
    const res = await api.post('/api/jugadores')
      .send({ nombre: 'Sin Seleccion', equipo: 99, posicion: 'Defensa', dorsal: 5 });
    assert.equal(res.status, 400);
    assert.equal(res.body.errores.equipo, 'La selección no existe');
  });

  it('responde 400 si el cuerpo no es JSON válido', async () => {
    const res = await api.post('/api/jugadores')
      .set('Content-Type', 'application/json').send('{"nombre": ');
    assert.equal(res.status, 400);
  });
});
