import { useCallback, useEffect, useState } from 'react';
import { obtenerUsuarios, obtenerRoles } from '../../api/plantillaApi.js';
import Usuarios from './Usuarios.jsx';
import Roles from './Roles.jsx';
import Permisos from './Permisos.jsx';

// Pestaña "Usuarios y permisos": tres secciones con alta, edicion y baja.
// Cada boton aparece solo si el rol tiene el permiso; la API vuelve a revisarlo en cada peticion.
export default function PanelAdministracion({ usuario, puede, onAviso }) {
  const [seccion, setSeccion] = useState('usuarios');
  const [datos, setDatos] = useState({ estado: 'cargando', usuarios: [], roles: [], permisos: [], error: '' });
  const [version, setVersion] = useState(0);
  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const control = new AbortController();
    Promise.all([obtenerUsuarios(control.signal), obtenerRoles(control.signal)])
      .then(([u, r]) => setDatos({ estado: 'listo', usuarios: u.data, ...r.data, error: '' }))
      .catch((e) => e.name !== 'AbortError' && setDatos((d) => ({ ...d, estado: 'error', error: e.message })));
    return () => control.abort();
  }, [version]);

  if (datos.estado === 'cargando') {
    return <div className="estado" role="status"><span className="girador" /> Consultando usuarios…</div>;
  }
  if (datos.estado === 'error') {
    return <div className="estado error" role="alert">{datos.error}</div>;
  }

  const secciones = [
    ['usuarios', 'Usuarios', datos.usuarios.length],
    ['roles', 'Roles', datos.roles.length],
    ['permisos', 'Permisos', datos.permisos.length],
  ];
  const props = { datos, usuario, puede, onAviso, recargar, setDatos };

  return (
    <section className="panel panel-admin">
      <div className="subpestanas" role="tablist" aria-label="Administración">
        {secciones.map(([id, texto, n]) => (
          <button key={id} type="button" role="tab" aria-selected={seccion === id}
                  className={seccion === id ? 'subpestana activa' : 'subpestana'} onClick={() => setSeccion(id)}>
            {texto} <span className="contador">{n}</span>
          </button>
        ))}
      </div>
      <div className="contenido-admin" key={seccion}>
        {seccion === 'usuarios' && <Usuarios {...props} />}
        {seccion === 'roles' && <Roles {...props} />}
        {seccion === 'permisos' && <Permisos {...props} />}
      </div>
    </section>
  );
}
