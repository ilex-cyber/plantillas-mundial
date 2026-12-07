import { useState } from 'react';
import { crearPermiso, actualizarPermiso, eliminarPermiso } from '../../api/plantillaApi.js';
import Modal from '../Modal.jsx';
import Confirmar from '../Confirmar.jsx';

function FormularioPermiso({ permiso, onGuardar, onCancelar }) {
  const [campos, setCampos] = useState({ codigo: permiso?.codigo ?? '', descripcion: permiso?.descripcion ?? '' });
  const [errores, setErrores] = useState({});
  const [general, setGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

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

  return (
    <Modal titulo={permiso ? `Editar permiso: ${permiso.codigo}` : 'Nuevo permiso'} onCerrar={onCancelar}>
      <form onSubmit={enviar} noValidate className="formulario-admin">
        {general && <p className="error-general" role="alert">{general}</p>}
        <label className={`campo ${errores.codigo ? 'con-error' : ''}`}>
          <span>Código (recurso:acción)</span>
          <input value={campos.codigo} maxLength={40} placeholder="ej. reportes:ver" disabled={permiso?.sistema}
                 onChange={(e) => setCampos((c) => ({ ...c, codigo: e.target.value }))} />
          {errores.codigo && <span className="error-campo" role="alert">{errores.codigo}</span>}
        </label>
        <label className={`campo ${errores.descripcion ? 'con-error' : ''}`}>
          <span>Descripción</span>
          <textarea rows={2} maxLength={200} value={campos.descripcion}
                    onChange={(e) => setCampos((c) => ({ ...c, descripcion: e.target.value }))} />
          {errores.descripcion && <span className="error-campo" role="alert">{errores.descripcion}</span>}
        </label>
        {!permiso && <p className="nota-rol">El rol administrador recibe el permiso nuevo automáticamente.</p>}
        <div className="acciones">
          <button type="button" className="boton secundario" onClick={onCancelar}>Cancelar</button>
          <button type="submit" className="boton" disabled={enviando}>{enviando ? 'Guardando…' : permiso ? 'Guardar cambios' : 'Crear permiso'}</button>
        </div>
      </form>
    </Modal>
  );
}

// Catalogo de permisos. Los "de sistema" los revisa el codigo de la API: no se eliminan ni cambian de codigo.
export default function Permisos({ datos, puede, onAviso, recargar }) {
  const gestionar = puede('roles:gestionar');
  const [formulario, setFormulario] = useState(null);
  const [porEliminar, setPorEliminar] = useState(null);

  async function guardar(campos) {
    const r = formulario.permiso ? await actualizarPermiso(formulario.permiso.clave, campos) : await crearPermiso(campos);
    setFormulario(null);
    onAviso(r.mensaje);
    recargar();
  }

  async function eliminar() {
    const r = await eliminarPermiso(porEliminar.clave);
    setPorEliminar(null);
    onAviso(r.mensaje);
    recargar();
  }

  const rolesCon = (codigo) => datos.roles.filter((r) => r.permisos.includes(codigo)).map((r) => r.nombre);

  return (
    <>
      <div className="barra-admin">
        <p className="ayuda-panel">Los permisos <b>de sistema</b> los usa la API para proteger sus rutas. Puedes crear permisos propios para nuevas funciones.</p>
        {gestionar && <button type="button" className="boton" onClick={() => setFormulario({})}>+ Nuevo permiso</button>}
      </div>
      <ul className="rejilla-permisos">
        {datos.permisos.map((p, i) => (
          <li key={p.clave} className="tarjeta-permiso aparece" style={{ '--d': `${i * 35}ms` }}>
            <div>
              <code>{p.codigo}</code>
              {p.sistema && <span className="etiqueta-sistema">🔒 sistema</span>}
              <p>{p.descripcion}</p>
              <div className="roles-del-permiso">
                {rolesCon(p.codigo).map((r) => <span key={r} className={`rol rol-${r}`}>{r}</span>)}
              </div>
            </div>
            {gestionar && (
              <div className="acciones-tarjeta">
                <button type="button" className="mini" onClick={() => setFormulario({ permiso: p })} aria-label={`Editar el permiso ${p.codigo}`}>Editar</button>
                {!p.sistema && (
                  <button type="button" className="mini peligro" onClick={() => setPorEliminar(p)} aria-label={`Eliminar el permiso ${p.codigo}`}>Eliminar</button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {formulario && <FormularioPermiso permiso={formulario.permiso} onGuardar={guardar} onCancelar={() => setFormulario(null)} />}
      {porEliminar && (
        <Confirmar titulo={`¿Eliminar el permiso ${porEliminar.codigo}?`} onConfirmar={eliminar} onCancelar={() => setPorEliminar(null)}>
          <p>Se quitará de todos los roles que lo tienen. Esta acción no se puede deshacer.</p>
        </Confirmar>
      )}
    </>
  );
}
