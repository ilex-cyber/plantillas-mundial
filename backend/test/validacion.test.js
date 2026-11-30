// Pruebas unitarias de las reglas de validacion (no necesitan base de datos)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validarJugador } from '../src/validaciones/jugador.js';

const valido = { nombre: 'Lautaro Martínez', equipo: 3, posicion: 'Delantero', dorsal: 22 };

describe('validarJugador', () => {
  it('acepta un jugador con todos los datos correctos', () => {
    const r = validarJugador(valido);
    assert.equal(r.valido, true);
    assert.deepEqual(r.errores, {});
  });

  it('normaliza espacios del nombre y convierte texto numérico', () => {
    const r = validarJugador({ ...valido, nombre: '  Lautaro   Martínez ', equipo: '3', dorsal: '22' });
    assert.equal(r.valido, true);
    assert.deepEqual(r.datos, { nombre: 'Lautaro Martínez', equipo: 3, posicion: 'Delantero', dorsal: 22 });
  });

  it('rechaza un nombre vacío o demasiado corto', () => {
    assert.equal(validarJugador({ ...valido, nombre: '   ' }).errores.nombre, 'El nombre es obligatorio');
    assert.match(validarJugador({ ...valido, nombre: 'Li' }).errores.nombre, /entre 3 y 60/);
  });

  it('rechaza números o símbolos en el nombre', () => {
    assert.match(validarJugador({ ...valido, nombre: 'Jugador 23' }).errores.nombre, /solo admite letras/);
    assert.match(validarJugador({ ...valido, nombre: '<script>' }).errores.nombre, /solo admite letras/);
  });

  it('acepta acentos, ñ, apóstrofo y guion', () => {
    assert.equal(validarJugador({ ...valido, nombre: "N'Golo Kanté-Muñoz" }).valido, true);
  });

  it('rechaza dorsales fuera de 1 a 26 o con decimales', () => {
    for (const dorsal of [0, 27, 7.5, '', 'diez', null]) {
      assert.match(validarJugador({ ...valido, dorsal }).errores.dorsal ?? '', /entre 1 y 26/, `dorsal ${dorsal}`);
    }
  });

  it('rechaza una posición que no está en el catálogo', () => {
    assert.match(validarJugador({ ...valido, posicion: 'Arquero' }).errores.posicion, /Portero, Defensa/);
  });

  it('rechaza una selección vacía o no numérica', () => {
    assert.ok(validarJugador({ ...valido, equipo: '' }).errores.equipo);
    assert.ok(validarJugador({ ...valido, equipo: 'abc' }).errores.equipo);
  });

  it('reporta todos los campos con error a la vez', () => {
    const r = validarJugador({});
    assert.equal(r.valido, false);
    assert.deepEqual(Object.keys(r.errores).sort(), ['dorsal', 'equipo', 'nombre', 'posicion']);
  });
});
