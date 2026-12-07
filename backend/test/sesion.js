// Apoyo para las pruebas: devuelve un cliente HTTP (supertest.agent) que conserva la cookie de sesion
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';

export const CUENTAS = {
  administrador: { usuario: 'angel',    variable: 'USUARIO_ADMIN_CONTRASENA' },
  capturista:    { usuario: 'roberto',  variable: 'USUARIO_CAPTURISTA_CONTRASENA' },
  consultor:     { usuario: 'invitado', variable: 'USUARIO_CONSULTOR_CONTRASENA' },
};

export const contrasenaDe = (rol) => process.env[CUENTAS[rol].variable];

export async function sesionComo(rol) {
  const agente = request.agent(app);
  const res = await agente.post('/api/auth/login')
    .send({ usuario: CUENTAS[rol].usuario, contrasena: contrasenaDe(rol) });
  assert.equal(res.status, 200, `no se pudo iniciar sesión como ${rol}: ${res.body.error}`);
  return agente;
}

// Sesion con una cuenta creada durante la prueba
export async function sesionDe(usuario, contrasena) {
  const agente = request.agent(app);
  const res = await agente.post('/api/auth/login').send({ usuario, contrasena });
  assert.equal(res.status, 200, `no se pudo iniciar sesión como ${usuario}: ${res.body.error}`);
  return agente;
}
