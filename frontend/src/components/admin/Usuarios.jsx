import { useState } from 'react';
import { crearUsuario, actualizarUsuario, eliminarUsuario } from '../../api/plantillaApi.js';
import { iniciales } from '../../utils/equipos.js';
import Modal from '../Modal.jsx';
import Confirmar from '../Confirmar.jsx';

const fecha = (iso) =>
  iso ? new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : 'Nunca';

// Contrasena aleatoria y legible para cuentas nuevas (el administrador la comparte con la persona)
function generarContrasena() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const azar = crypto.getRandomValues(new Uint32Array(14));
  return Array.from(azar, (n) => letras[n % letras.length]).join('').replace(/(.{4})(.{5})(.{5})/, '$1-$2-$3');
}

function FormularioUsuario({ cuenta, roles, esUnoMismo, onGuardar, onCancelar }) {
  const editando = Boolean(cuenta);
  const [campos, setCampos] = useState({
    usuario: cuenta?.usuario ?? '', nombre: cuenta?.nombre ?? '', rol: cuenta?.rol ?? roles.at(-1)?.nombre ?? '',
    contrasena: '', activo: cuenta?.activo ?? true,
  });
  const [ver, setVer] = useState(false);
  const [errores, setErrores] = useState({});
  const [general, setGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setCampos((c) => ({ ...c, [campo]: valor }));
    setErrores((er) => ({ ...er, [campo]: undefined }));
  };

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    setGeneral('');
    try {
      await onGuardar(campos);
    } catch (err) {
      setErrores(err.errores ?? {});
      setGeneral(err.message);
      setEnviando(false);
    }
  }

  const error = (c) => errores[c] && <span className="error-campo" role="alert">{errores[c]}</span>;
  return (
    <Modal titulo={editando ? `Editar cuenta: ${cuenta.usuario}` : 'Nueva cuenta'} onCerrar={onCancelar}>
      <form onSubmit={enviar} noValidate className="formulario-admin">
        {general && <p className="error-general" role="alert">{general}</p>}
        <div className="fila-campos">
          <label className={`campo ${errores.usuario ? 'con-error' : ''}`}>
            <span>Usuario</span>
            <input value={campos.usuario} onChange={cambiar('usuario')} autoCapitalize="none" spellCheck="false"
                   placeholder="ej. maria.lopez" maxLength={30} />
            {error('usuario')}
          </label>
          <label className={`campo ${errores.rol ? 'con-error' : ''}`}>
            <span>Rol</span>
            <select value={campos.rol} onChange={cambiar('rol')} disabled={esUnoMismo}>
              {roles.map((r) => <option key={r.clave} value={r.nombre}>{r.nombre}</option>)}
            </select>
            {error('rol')}
          </label>
        </div>
        <label className={`campo ${errores.nombre ? 'con-error' : ''}`}>
          <span>Nombre completo</span>
          <input value={campos.nombre} onChange={cambiar('nombre')} maxLength={80} />
          {error('nombre')}
        </label>
        <label className={`campo ${errores.contrasena ? 'con-error' : ''}`}>
          <span>{editando ? 'Nueva contraseña (déjala vacía para conservar la actual)' : 'Contraseña (mínimo 10 caracteres)'}</span>
          <span className="con-boton">
            <input type={ver ? 'text' : 'password'} value={campos.contrasena} onChange={cambiar('contrasena')}
                   autoComplete="new-password" />
            <button type="button" className="mini" onClick={() => setVer((v) => !v)}>{ver ? 'Ocultar' : 'Mostrar'}</button>
            <button type="button" className="mini" onClick={() => { setCampos((c) => ({ ...c, contrasena: generarContrasena() })); setVer(true); }}>
              Generar
            </button>
          </span>
          {error('contrasena')}
        </label>
        <label className="interruptor">
          <input type="checkbox" checked={campos.activo} onChange={cambiar('activo')} disabled={esUnoMismo} />
          <span className="interruptor-pista" aria-hidden="true" />
          Cuenta activa (puede iniciar sesión)
        </label>
        {esUnoMismo && <p className="nota-rol">Es tu propia cuenta: no puedes cambiar tu rol ni desactivarla.</p>}
        <div className="acciones">
          <button type="button" className="boton secundario" onClick={onCancelar}>Cancelar</button>
          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear cuenta'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Usuarios({ datos, usuario, puede, onAviso, recargar }) {
  const [formulario, setFormulario] = useState(null);   // null | { cuenta? }
  const [porEliminar, setPorEliminar] = useState(null);
  const [texto, setTexto] = useState('');
  const visibles = datos.usuarios.filter((u) =>
    `${u.usuario} ${u.nombre} ${u.rol}`.toLowerCase().includes(texto.toLowerCase()));

  async function guardar(campos) {
    const r = formulario.cuenta
      ? await actualizarUsuario(formulario.cuenta.clave, campos)
      : await crearUsuario(campos);
    setFormulario(null);
    onAviso(r.mensaje);
    recargar();
  }

  async function eliminar() {
    const r = await eliminarUsuario(porEliminar.clave);
    setPorEliminar(null);
    onAviso(r.mensaje);
    recargar();
  }

  return (
    <>
      <div className="barra-admin">
        <input type="search" placeholder="Buscar por usuario, nombre o rol" value={texto} aria-label="Buscar cuentas"
               onChange={(e) => setTexto(e.target.value)} />
        {puede('usuarios:crear') && (
          <button type="button" className="boton" onClick={() => setFormulario({})}>+ Nueva cuenta</button>
        )}
      </div>
      <div className="tabla-envoltura">
        <table className="tabla">
          <thead>
            <tr><th>Cuenta</th><th>Rol</th><th>Estado</th><th>Último acceso</th><th><span className="oculto">Acciones</span></th></tr>
          </thead>
          <tbody>
            {visibles.map((u, i) => (
              <tr key={u.clave} className="aparece" style={{ '--d': `${i * 40}ms` }}>
                <td>
                  <span className="cuenta">
                    <span className={`inicial rol-fondo-${u.rol}`}>{iniciales(u.nombre)}</span>
                    <span><b>{u.nombre}</b><br /><code>{u.usuario}</code>{u.usuario === usuario.usuario && <small> (tú)</small>}</span>
                  </span>
                </td>
                <td><span className={`rol rol-${u.rol}`}>{u.rol}</span></td>
                <td>
                  <span className={`estado-cuenta ${u.activo ? 'activa' : 'inactiva'}`}>{u.activo ? 'Activa' : 'Inactiva'}</span>
                  {u.bloqueado && <span className="estado-cuenta bloqueada">Bloqueada</span>}
                </td>
                <td>{fecha(u.ultimo_acceso)}</td>
                <td className="celda-acciones">
                  {puede('usuarios:editar') && (
                    <button type="button" className="mini" onClick={() => setFormulario({ cuenta: u })}
                            aria-label={`Editar la cuenta ${u.usuario}`}>Editar</button>
                  )}
                  {puede('usuarios:eliminar') && u.usuario !== usuario.usuario && (
                    <button type="button" className="mini peligro" onClick={() => setPorEliminar(u)}
                            aria-label={`Eliminar la cuenta ${u.usuario}`}>Eliminar</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {formulario && (
        <FormularioUsuario cuenta={formulario.cuenta} roles={datos.roles}
                           esUnoMismo={formulario.cuenta?.usuario === usuario.usuario}
                           onGuardar={guardar} onCancelar={() => setFormulario(null)} />
      )}
      {porEliminar && (
        <Confirmar titulo={`¿Eliminar la cuenta ${porEliminar.usuario}?`} onConfirmar={eliminar} onCancelar={() => setPorEliminar(null)}>
          <p><b>{porEliminar.nombre}</b> ya no podrá iniciar sesión, y se borrarán su álbum y sus plantillas.
            Esta acción no se puede deshacer. Si solo quieres impedir el acceso, desactiva la cuenta.</p>
        </Confirmar>
      )}
    </>
  );
}
