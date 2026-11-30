import { useEffect, useState } from 'react';
import { obtenerSesion, cerrarSesion, EVENTO_SESION_EXPIRADA } from './api/plantillaApi.js';
import Login from './components/Login.jsx';
import App from './App.jsx';

// Decide que mostrar segun la sesion: verificando, formulario de acceso o la aplicacion
export default function Raiz() {
  const [sesion, setSesion] = useState({ estado: 'verificando', usuario: null, aviso: '' });

  // Al abrir la pagina se pregunta a la API si la cookie de sesion sigue vigente
  useEffect(() => {
    const control = new AbortController();
    obtenerSesion(control.signal)
      .then((r) => setSesion({ estado: 'activa', usuario: r.data, aviso: '' }))
      .catch((e) => e.name !== 'AbortError' && setSesion({ estado: 'sin-sesion', usuario: null, aviso: '' }));
    return () => control.abort();
  }, []);

  // Si cualquier peticion recibe 401, se vuelve al formulario de acceso
  useEffect(() => {
    const alExpirar = () =>
      setSesion({ estado: 'sin-sesion', usuario: null, aviso: 'Tu sesión expiró. Inicia sesión de nuevo.' });
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, []);

  async function salir() {
    await cerrarSesion().catch(() => {});
    setSesion({ estado: 'sin-sesion', usuario: null, aviso: 'Cerraste sesión.' });
  }

  if (sesion.estado === 'verificando') {
    return (
      <div className="pantalla-carga" role="status">
        <span className="girador" /> Verificando sesión…
      </div>
    );
  }
  if (sesion.estado === 'sin-sesion') {
    return <Login aviso={sesion.aviso} onEntrar={(usuario) => setSesion({ estado: 'activa', usuario, aviso: '' })} />;
  }
  return <App usuario={sesion.usuario} onSalir={salir} />;
}
