// Pruebas de la foto de cada jugador (subir, ver y quitar)
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/db/pool.js';
import { sesionComo } from './sesion.js';

// PNG real de 1x1 pixel
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const NOMBRE = 'Prueba Automatizada Foto';
let admin, consultor, clave;

before(async () => {
  admin = await sesionComo('administrador');
  consultor = await sesionComo('consultor');
  const res = await admin.post('/api/jugadores').send({ nombre: NOMBRE, equipo: 4, posicion: 'Defensa', dorsal: 26 });
  clave = res.body.data.clave;
});

after(async () => {
  await pool.query('DELETE FROM jugadores WHERE nombre_jugador = $1', [NOMBRE]);
  await pool.end();
});

describe('Foto del jugador', () => {
  it('sin foto, GET responde 404 y el jugador trae foto: null', async () => {
    assert.equal((await admin.get(`/api/jugadores/${clave}/foto`)).status, 404);
    assert.equal((await admin.get(`/api/jugadores/${clave}`)).body.data.foto, null);
  });

  it('el consultor no puede subir fotos (403)', async () => {
    assert.equal((await consultor.put(`/api/jugadores/${clave}/foto`).send({ imagen: PNG })).status, 403);
  });

  it('rechaza contenido que no es imagen aunque diga image/png (400)', async () => {
    const falso = `data:image/png;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}`;
    const res = await admin.put(`/api/jugadores/${clave}/foto`).send({ imagen: falso });
    assert.equal(res.status, 400);
    assert.equal((await admin.put(`/api/jugadores/${clave}/foto`).send({ imagen: 'no-es-imagen' })).status, 400);
  });

  it('rechaza imágenes de más de 400 KB (400)', async () => {
    const grande = Buffer.alloc(410_000);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(grande);
    const res = await admin.put(`/api/jugadores/${clave}/foto`).send({ imagen: `data:image/png;base64,${grande.toString('base64')}` });
    assert.equal(res.status, 400);
  });

  it('sube la foto (200) y cualquier rol con jugadores:ver la puede ver', async () => {
    const res = await admin.put(`/api/jugadores/${clave}/foto`).send({ imagen: PNG });
    assert.equal(res.status, 200);
    assert.ok(res.body.data.foto > 0);
    const foto = await consultor.get(`/api/jugadores/${clave}/foto`);
    assert.equal(foto.status, 200);
    assert.equal(foto.headers['content-type'], 'image/png');
    assert.equal((await admin.get(`/api/jugadores/${clave}`)).body.data.foto, res.body.data.foto);
  });

  it('quita la foto (200) y el jugador vuelve al avatar', async () => {
    assert.equal((await admin.delete(`/api/jugadores/${clave}/foto`)).status, 200);
    assert.equal((await admin.get(`/api/jugadores/${clave}`)).body.data.foto, null);
  });
});
