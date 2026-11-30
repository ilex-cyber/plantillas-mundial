import { describe, it, expect } from 'vitest';
import { validarJugador } from './validarJugador.js';

// Comprueba que la copia de las reglas en el cliente se comporta igual que en la API
describe('validarJugador (cliente)', () => {
  const valido = { nombre: 'Lautaro Martínez', equipo: '3', posicion: 'Delantero', dorsal: '22' };

  it('acepta un jugador válido y convierte los números del formulario', () => {
    const r = validarJugador(valido);
    expect(r.valido).toBe(true);
    expect(r.datos).toEqual({ nombre: 'Lautaro Martínez', equipo: 3, posicion: 'Delantero', dorsal: 22 });
  });

  it.each([
    ['nombre', { nombre: 'Jugador 7' }],
    ['dorsal', { dorsal: '27' }],
    ['dorsal', { dorsal: '3.5' }],
    ['posicion', { posicion: 'Arquero' }],
    ['equipo', { equipo: '' }],
  ])('marca error en %s', (campo, cambio) => {
    expect(validarJugador({ ...valido, ...cambio }).errores[campo]).toBeTruthy();
  });
});
