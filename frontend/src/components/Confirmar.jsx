import { useEffect, useRef, useState } from 'react';

// Confirmacion generica para acciones irreversibles (eliminar cuenta, rol, permiso, plantilla...)
export default function Confirmar({ titulo, children, textoBoton = 'Eliminar', onConfirmar, onCancelar }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const cancelar = useRef(null);
  const alCancelar = useRef(onCancelar);
  alCancelar.current = onCancelar;

  useEffect(() => {
    cancelar.current?.focus();   // el foco inicia en la opcion segura
    const alPresionar = (e) => e.key === 'Escape' && alCancelar.current();
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, []);

  async function confirmar() {
    setEnviando(true);
    setError('');
    try {
      await onConfirmar();
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <div className="fondo-modal" onMouseDown={(e) => e.target === e.currentTarget && onCancelar()}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-label={titulo}>
        <h2>{titulo}</h2>
        <div className="texto-baja">{children}</div>
        {error && <p className="error-general" role="alert">{error}</p>}
        <div className="acciones">
          <button ref={cancelar} type="button" className="boton secundario" onClick={onCancelar}>Cancelar</button>
          <button type="button" className="boton peligro" onClick={confirmar} disabled={enviando}>
            {enviando ? 'Procesando…' : textoBoton}
          </button>
        </div>
      </div>
    </div>
  );
}
