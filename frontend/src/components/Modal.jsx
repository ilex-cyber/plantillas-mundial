import { useEffect, useRef } from 'react';

// Ventana modal reutilizable: enfoca el primer control, cierra con Escape o al hacer clic afuera
export default function Modal({ titulo, onCerrar, children, ancho = 'normal', etiqueta, rol = 'dialog' }) {
  const caja = useRef(null);
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;  // siempre la version mas reciente, sin volver a mover el foco
  useEffect(() => {
    const primero = caja.current?.querySelector('[data-autofocus], input, select, textarea, button');
    primero?.focus();
    const alPresionar = (e) => e.key === 'Escape' && cerrar.current();
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, []);

  return (
    <div className="fondo-modal" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div ref={caja} className={`modal modal-${ancho}`} role={rol} aria-modal="true" aria-label={etiqueta ?? titulo}>
        {titulo && <h2>{titulo}</h2>}
        {children}
      </div>
    </div>
  );
}
