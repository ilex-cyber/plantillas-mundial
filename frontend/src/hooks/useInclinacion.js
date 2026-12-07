import { useCallback, useRef } from 'react';

// Inclina un elemento en 3D siguiendo el puntero (efecto de carta holografica).
// Escribe variables CSS (--rx, --ry, --mx, --my) en lugar de usar estado: no provoca renders.
export function useInclinacion(maximo = 14) {
  const ref = useRef(null);
  const marco = useRef(0);

  const onPointerMove = useCallback((e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(marco.current);
    marco.current = requestAnimationFrame(() => {
      el.style.setProperty('--ry', `${(x - 0.5) * maximo * 2}deg`);
      el.style.setProperty('--rx', `${(0.5 - y) * maximo * 2}deg`);
      el.style.setProperty('--mx', `${x * 100}%`);
      el.style.setProperty('--my', `${y * 100}%`);
    });
  }, [maximo]);

  const onPointerLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(marco.current);
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  }, []);

  return { ref, onPointerMove, onPointerLeave };
}
