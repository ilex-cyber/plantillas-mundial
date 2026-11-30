import { useEffect } from 'react';

// Mensaje temporal de confirmacion (se cierra solo a los 4 segundos)
export default function Aviso({ mensaje, onCerrar }) {
  useEffect(() => {
    if (!mensaje) return undefined;
    const t = setTimeout(onCerrar, 4000);
    return () => clearTimeout(t);
  }, [mensaje, onCerrar]);

  if (!mensaje) return null;
  return (
    <div className="aviso" role="status">
      <span>{mensaje}</span>
      <button type="button" onClick={onCerrar} aria-label="Cerrar aviso">×</button>
    </div>
  );
}
