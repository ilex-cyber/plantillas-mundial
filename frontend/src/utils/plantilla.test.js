import { describe, it, expect } from 'vitest';
import { FORMACIONES, evaluarPlantilla, rendimiento, simularPartido, generador } from './plantilla.js';

const j = (clave, posicion, valoracion, equipo = 'Argentina') => ({ clave, nombre: `J${clave}`, posicion, valoracion, equipo });

describe('formaciones', () => {
  it('todas tienen 11 puestos, un solo portero y es el primero', () => {
    for (const lugares of Object.values(FORMACIONES)) {
      expect(lugares).toHaveLength(11);
      expect(lugares[0][0]).toBe('Portero');
      expect(lugares.filter(([p]) => p === 'Portero')).toHaveLength(1);
    }
  });
});

describe('evaluarPlantilla', () => {
  it('un jugador fuera de posición rinde menos, y un portero de campo mucho menos', () => {
    expect(rendimiento(j(1, 'Defensa', 80), 'Defensa')).toBe(80);
    expect(rendimiento(j(1, 'Defensa', 80), 'Delantero')).toBe(72);
    expect(rendimiento(j(1, 'Portero', 80), 'Delantero')).toBe(55);
  });

  it('calcula media, química y poder de una plantilla completa', () => {
    const lugares = FORMACIONES['4-3-3'];
    const mapa = {};
    const puestos = {};
    lugares.forEach(([posicion], i) => { mapa[i + 1] = j(i + 1, posicion, 80); puestos[i] = i + 1; });
    const r = evaluarPlantilla('4-3-3', puestos, mapa);
    expect(r.completos).toBe(11);
    expect(r.media).toBe(80);
    expect(r.quimica).toBe(100);   // 11 en posicion (66) + 10 enlaces de la misma seleccion (34)
    expect(r.poder).toBe(80);
  });

  it('una plantilla vacía o incompleta tiene menos poder', () => {
    expect(evaluarPlantilla('4-4-2', {}, {})).toMatchObject({ media: 0, poder: 0, completos: 0, quimica: 0 });
    const r = evaluarPlantilla('4-4-2', { 0: 1 }, { 1: j(1, 'Portero', 88) });
    expect(r.media).toBe(88);
    expect(r.poder).toBeLessThan(15);
  });
});

describe('simularPartido', () => {
  const equipo = (poder, nombre) => ({ nombre, poder, jugadores: [j(1, 'Delantero', poder), j(2, 'Portero', poder)] });

  it('con la misma semilla el partido se repite exacto', () => {
    const a = simularPartido(equipo(85, 'A'), equipo(80, 'B'), generador(42));
    const b = simularPartido(equipo(85, 'A'), equipo(80, 'B'), generador(42));
    expect(a).toEqual(b);
  });

  it('el marcador coincide con los goles y el equipo mucho más fuerte gana más seguido', () => {
    const azar = generador(7);
    let victorias = 0;
    for (let i = 0; i < 300; i++) {
      const r = simularPartido(equipo(92, 'Fuerte'), equipo(62, 'Débil'), azar);
      expect(r.marcador.local + r.marcador.visitante).toBe(r.goles.length);
      if (r.resultado === 'victoria') victorias++;
    }
    expect(victorias).toBeGreaterThan(200);
  });
});
