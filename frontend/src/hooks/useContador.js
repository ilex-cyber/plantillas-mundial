import { useEffect, useRef, useState } from 'react';

const sinMovimiento = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Cuenta animada: cuando cambia el valor, el numero "corre" hasta el nuevo valor
export function useContador(valor, duracion = 900) {
  const [mostrado, setMostrado] = useState(valor);
  const desde = useRef(valor);

  useEffect(() => {
    if (sinMovimiento() || typeof requestAnimationFrame === 'undefined') {
      setMostrado(valor);
      desde.current = valor;
      return undefined;
    }
    const inicio = performance.now();
    const origen = desde.current;
    let marco;
    const paso = (t) => {
      const p = Math.min(1, (t - inicio) / duracion);
      const suave = 1 - (1 - p) ** 3;
      const actual = Math.round(origen + (valor - origen) * suave);
      setMostrado(actual);
      desde.current = actual;
      if (p < 1) marco = requestAnimationFrame(paso);
    };
    marco = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(marco);
  }, [valor, duracion]);

  return mostrado;
}
