import { useEffect, useRef, useState } from 'react';

// Ventana de confirmacion antes de dar de baja. Si el usuario cancela no se envia ninguna peticion.
export default function ConfirmarBaja({ jugador, onConfirmar, onCancelar }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const botonCancelar = useRef(null);

  useEffect(() => {
    botonCancelar.current?.focus(); // el foco inicia en la opcion segura
    const alPresionar = (e) => e.key === 'Escape' && onCancelar();
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [onCancelar]);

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
      <div className="modal" role="alertdialog" aria-labelledby="titulo-baja" aria-describedby="detalle-baja">
        <h2 id="titulo-baja">¿Dar de baja a {jugador.nombre}?</h2>
        <p id="detalle-baja" className="texto-baja">
          Se eliminará de la plantilla de <strong>{jugador.equipo}</strong> (dorsal {jugador.dorsal}).
          Esta acción no se puede deshacer.
        </p>
        {error && <p className="error-general" role="alert">{error}</p>}
        <div className="acciones">
          <button ref={botonCancelar} type="button" className="boton secundario" onClick={onCancelar}>Cancelar</button>
          <button type="button" className="boton peligro" onClick={confirmar} disabled={enviando}>
            {enviando ? 'Dando de baja…' : 'Dar de baja'}
          </button>
        </div>
      </div>
    </div>
  );
}
