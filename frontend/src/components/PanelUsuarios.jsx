import { useEffect, useState } from 'react';
import { obtenerUsuarios, obtenerRoles } from '../api/plantillaApi.js';

const fecha = (iso) =>
  iso ? new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : 'Nunca';

// Vista del administrador: cuentas y matriz de roles y permisos (solo lectura)
export default function PanelUsuarios() {
  const [datos, setDatos] = useState({ estado: 'cargando', usuarios: [], roles: [], permisos: [], error: '' });

  useEffect(() => {
    const control = new AbortController();
    Promise.all([obtenerUsuarios(control.signal), obtenerRoles(control.signal)])
      .then(([u, r]) => setDatos({ estado: 'listo', usuarios: u.data, ...r.data, error: '' }))
      .catch((e) => e.name !== 'AbortError' && setDatos((d) => ({ ...d, estado: 'error', error: e.message })));
    return () => control.abort();
  }, []);

  if (datos.estado === 'cargando') {
    return <div className="estado" role="status"><span className="girador" /> Consultando usuarios…</div>;
  }
  if (datos.estado === 'error') {
    return <div className="estado error" role="alert">{datos.error}</div>;
  }

  return (
    <section className="panel">
      <h2>Usuarios</h2>
      <div className="tabla-envoltura">
        <table className="tabla">
          <thead>
            <tr><th>Usuario</th><th>Nombre</th><th>Rol</th><th>Último acceso</th></tr>
          </thead>
          <tbody>
            {datos.usuarios.map((u) => (
              <tr key={u.usuario}>
                <td><code>{u.usuario}</code></td>
                <td>{u.nombre}</td>
                <td><span className={`rol rol-${u.rol}`}>{u.rol}</span></td>
                <td>{fecha(u.ultimo_acceso)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Roles y permisos</h2>
      <p className="ayuda-panel">
        Cada ruta de la API exige un permiso. Si el rol no lo tiene, la API responde <code>403</code> y React
        ni siquiera muestra el botón.
      </p>
      <div className="tabla-envoltura">
        <table className="tabla matriz">
          <thead>
            <tr>
              <th>Permiso</th>
              {datos.roles.map((r) => <th key={r.nombre}><span className={`rol rol-${r.nombre}`}>{r.nombre}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {datos.permisos.map((p) => (
              <tr key={p.codigo}>
                <td><code>{p.codigo}</code><br /><span className="ayuda-panel">{p.descripcion}</span></td>
                {datos.roles.map((r) => (
                  <td key={r.nombre} className="celda-permiso">
                    {r.permisos.includes(p.codigo)
                      ? <span className="si" aria-label="Permitido">✓</span>
                      : <span className="no" aria-label="No permitido">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
