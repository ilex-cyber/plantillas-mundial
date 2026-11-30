import { useEffect, useRef, useState } from 'react';
import { validarJugador, POSICIONES } from '../utils/validarJugador.js';

const VACIO = { nombre: '', equipo: '', posicion: '', dorsal: '' };

// Formulario en ventana modal para registrar (y en el siguiente incremento, editar) un jugador.
// Valida en el cliente antes de enviar y muestra tambien los errores que devuelva la API.
export default function FormularioJugador({ equipos, jugador, equipoInicial = '', onGuardar, onCancelar }) {
  const editando = Boolean(jugador);
  const [campos, setCampos] = useState(() =>
    jugador
      ? { nombre: jugador.nombre, equipo: String(jugador.equipo_clave), posicion: jugador.posicion, dorsal: String(jugador.dorsal) }
      : { ...VACIO, equipo: equipoInicial });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const primerCampo = useRef(null);

  useEffect(() => { primerCampo.current?.focus(); }, []);
  useEffect(() => {
    const alPresionar = (e) => e.key === 'Escape' && onCancelar();
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [onCancelar]);

  const cambiar = (campo) => (e) => {
    setCampos((c) => ({ ...c, [campo]: e.target.value }));
    setErrores((er) => ({ ...er, [campo]: undefined }));
  };

  async function enviar(e) {
    e.preventDefault();
    const { valido, errores: erroresCliente, datos } = validarJugador(campos);
    if (!valido) {
      setErrores(erroresCliente);
      return;
    }
    setEnviando(true);
    setErrorGeneral('');
    try {
      await onGuardar(datos);
    } catch (err) {
      setErrores(err.errores ?? {});
      setErrorGeneral(err.message);
      setEnviando(false);
    }
  }

  const error = (campo) => errores[campo] && (
    <span className="error-campo" role="alert">{errores[campo]}</span>
  );

  return (
    <div className="fondo-modal" onMouseDown={(e) => e.target === e.currentTarget && onCancelar()}>
      <form className="modal" onSubmit={enviar} noValidate aria-label={editando ? 'Editar jugador' : 'Registrar jugador'}>
        <h2>{editando ? 'Editar jugador' : 'Registrar jugador'}</h2>
        {errorGeneral && <p className="error-general" role="alert">{errorGeneral}</p>}

        <label className={errores.nombre ? 'campo con-error' : 'campo'}>
          <span>Nombre</span>
          <input ref={primerCampo} value={campos.nombre} onChange={cambiar('nombre')} maxLength={60}
                 placeholder="Ej. Lautaro Martínez" />
          {error('nombre')}
        </label>

        <label className={errores.equipo ? 'campo con-error' : 'campo'}>
          <span>Selección</span>
          <select value={campos.equipo} onChange={cambiar('equipo')}>
            <option value="">Elige una selección</option>
            {equipos.map((eq) => <option key={eq.clave} value={eq.clave}>{eq.nombre}</option>)}
          </select>
          {error('equipo')}
        </label>

        <div className="fila-campos">
          <label className={errores.posicion ? 'campo con-error' : 'campo'}>
            <span>Posición</span>
            <select value={campos.posicion} onChange={cambiar('posicion')}>
              <option value="">Elige una posición</option>
              {POSICIONES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            {error('posicion')}
          </label>
          <label className={errores.dorsal ? 'campo con-error' : 'campo'}>
            <span>Dorsal</span>
            <input type="number" min="1" max="26" value={campos.dorsal} onChange={cambiar('dorsal')} placeholder="1 a 26" />
            {error('dorsal')}
          </label>
        </div>

        <div className="acciones">
          <button type="button" className="boton secundario" onClick={onCancelar}>Cancelar</button>
          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar'}
          </button>
        </div>
      </form>
    </div>
  );
}
