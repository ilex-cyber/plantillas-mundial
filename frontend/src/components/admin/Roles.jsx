import { useState } from 'react';
import { crearRol, actualizarRol, eliminarRol } from '../../api/plantillaApi.js';
import Modal from '../Modal.jsx';
import Confirmar from '../Confirmar.jsx';

function FormularioRol({ rol, permisos, onGuardar, onCancelar }) {
  const [campos, setCampos] = useState({
    nombre: rol?.nombre ?? '', descripcion: rol?.descripcion ?? '', permisos: rol?.permisos ?? ['jugadores:ver', 'juego:jugar'],
  });
  const [errores, setErrores] = useState({});
  const [general, setGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const alternar = (codigo) => setCampos((c) => ({
    ...c, permisos: c.permisos.includes(codigo) ? c.permisos.filter((p) => p !== codigo) : [...c.permisos, codigo],
  }));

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
    <Modal titulo={rol ? `Editar rol: ${rol.nombre}` : 'Nuevo rol'} onCerrar={onCancelar}>
      <form onSubmit={enviar} noValidate className="formulario-admin">
        {general && <p className="error-general" role="alert">{general}</p>}
        <label className={`campo ${errores.nombre ? 'con-error' : ''}`}>
          <span>Nombre del rol</span>
          <input value={campos.nombre} maxLength={20} placeholder="ej. supervisor" disabled={rol?.sistema}
                 onChange={(e) => setCampos((c) => ({ ...c, nombre: e.target.value }))} />
          {errores.nombre && <span className="error-campo" role="alert">{errores.nombre}</span>}
        </label>
        <label className="campo">
          <span>Descripción</span>
          <textarea rows={2} maxLength={200} value={campos.descripcion}
                    onChange={(e) => setCampos((c) => ({ ...c, descripcion: e.target.value }))} />
        </label>
        <fieldset className="lista-permisos" disabled={rol?.sistema}>
          <legend>Permisos {rol?.sistema && '(el rol de sistema los tiene todos)'}</legend>
          {permisos.map((p) => (
            <label key={p.clave} className="permiso-opcion">
              <input type="checkbox" checked={campos.permisos.includes(p.codigo)} onChange={() => alternar(p.codigo)} />
              <span><code>{p.codigo}</code><small>{p.descripcion}</small></span>
            </label>
          ))}
        </fieldset>
        {errores.permisos && <p className="error-campo" role="alert">{errores.permisos}</p>}
        <div className="acciones">
          <button type="button" className="boton secundario" onClick={onCancelar}>Cancelar</button>
          <button type="submit" className="boton" disabled={enviando}>{enviando ? 'Guardando…' : rol ? 'Guardar cambios' : 'Crear rol'}</button>
        </div>
      </form>
    </Modal>
  );
}

// Matriz de roles × permisos. Con roles:gestionar cada casilla se activa o desactiva con un clic.
export default function Roles({ datos, puede, onAviso, recargar, setDatos }) {
  const gestionar = puede('roles:gestionar');
  const [formulario, setFormulario] = useState(null);
  const [porEliminar, setPorEliminar] = useState(null);
  const [ocupado, setOcupado] = useState('');

  async function alternar(rol, codigo) {
    const permisos = rol.permisos.includes(codigo) ? rol.permisos.filter((p) => p !== codigo) : [...rol.permisos, codigo];
    const clave = `${rol.clave}-${codigo}`;
    setOcupado(clave);
    // Actualizacion optimista: la casilla cambia al instante y se revierte si la API la rechaza
    setDatos((d) => ({ ...d, roles: d.roles.map((r) => (r.clave === rol.clave ? { ...r, permisos } : r)) }));
    try {
      await actualizarRol(rol.clave, { nombre: rol.nombre, descripcion: rol.descripcion, permisos });
      onAviso(`${rol.nombre}: ${rol.permisos.includes(codigo) ? 'sin' : 'con'} ${codigo}`);
    } catch (err) {
      onAviso(err.message);
      recargar();
    } finally {
      setOcupado('');
    }
  }

  async function guardar(campos) {
    const r = formulario.rol ? await actualizarRol(formulario.rol.clave, campos) : await crearRol(campos);
    setFormulario(null);
    onAviso(r.mensaje);
    recargar();
  }

  async function eliminar() {
    const r = await eliminarRol(porEliminar.clave);
    setPorEliminar(null);
    onAviso(r.mensaje);
    recargar();
  }

  return (
    <>
      <div className="barra-admin">
        <p className="ayuda-panel">
          Cada ruta de la API exige un permiso. Si el rol no lo tiene, la API responde <code>403</code> y React
          ni siquiera muestra el botón.{gestionar && ' Toca una casilla para conceder o retirar un permiso.'}
        </p>
        {gestionar && <button type="button" className="boton" onClick={() => setFormulario({})}>+ Nuevo rol</button>}
      </div>
      <div className="tarjetas-roles">
        {datos.roles.map((r, i) => (
          <article key={r.clave} className={`tarjeta-rol aparece rol-borde-${r.nombre}`} style={{ '--d': `${i * 60}ms` }}>
            <header>
              <span className={`rol rol-${r.nombre}`}>{r.nombre}</span>
              {r.sistema && <span className="etiqueta-sistema" title="Rol de sistema">🔒 sistema</span>}
            </header>
            <p>{r.descripcion || 'Sin descripción'}</p>
            <footer>
              <span>{r.usuarios} cuenta{r.usuarios === 1 ? '' : 's'} · {r.permisos.length} permisos</span>
              {gestionar && (
                <span>
                  <button type="button" className="mini" onClick={() => setFormulario({ rol: r })} aria-label={`Editar el rol ${r.nombre}`}>Editar</button>
                  {!r.sistema && (
                    <button type="button" className="mini peligro" onClick={() => setPorEliminar(r)} aria-label={`Eliminar el rol ${r.nombre}`}>Eliminar</button>
                  )}
                </span>
              )}
            </footer>
          </article>
        ))}
      </div>
      <div className="tabla-envoltura">
        <table className="tabla matriz">
          <thead>
            <tr>
              <th>Permiso</th>
              {datos.roles.map((r) => <th key={r.clave}><span className={`rol rol-${r.nombre}`}>{r.nombre}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {datos.permisos.map((p) => (
              <tr key={p.clave}>
                <td><code>{p.codigo}</code><br /><span className="ayuda-panel">{p.descripcion}</span></td>
                {datos.roles.map((r) => {
                  const tiene = r.permisos.includes(p.codigo);
                  const editable = gestionar && !r.sistema;
                  return (
                    <td key={r.clave} className="celda-permiso">
                      {editable ? (
                        <button type="button" className={`casilla ${tiene ? 'si' : 'no'}`} disabled={ocupado === `${r.clave}-${p.codigo}`}
                                onClick={() => alternar(r, p.codigo)} aria-pressed={tiene}
                                aria-label={`${r.nombre}: ${p.codigo}`}>{tiene ? '✓' : ''}</button>
                      ) : tiene
                        ? <span className="si" aria-label="Permitido">✓</span>
                        : <span className="no" aria-label="No permitido">—</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {formulario && (
        <FormularioRol rol={formulario.rol} permisos={datos.permisos} onGuardar={guardar} onCancelar={() => setFormulario(null)} />
      )}
      {porEliminar && (
        <Confirmar titulo={`¿Eliminar el rol ${porEliminar.nombre}?`} onConfirmar={eliminar} onCancelar={() => setPorEliminar(null)}>
          <p>{porEliminar.usuarios > 0
            ? `Tiene ${porEliminar.usuarios} cuenta(s): primero asígnales otro rol.`
            : 'El rol no tiene cuentas asignadas. Esta acción no se puede deshacer.'}</p>
        </Confirmar>
      )}
    </>
  );
}
