import { useState } from 'react';
import { iniciarSesion } from '../api/plantillaApi.js';
import FondoAnimado from './FondoAnimado.jsx';

// Formulario de inicio de sesion
export default function Login({ aviso, onEntrar }) {
  const [datos, setDatos] = useState({ usuario: '', contrasena: '' });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [verContrasena, setVerContrasena] = useState(false);

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  async function enviar(e) {
    e.preventDefault();
    const faltan = {};
    if (!datos.usuario.trim()) faltan.usuario = 'Escribe tu usuario';
    if (!datos.contrasena) faltan.contrasena = 'Escribe tu contraseña';
    setErrores(faltan);
    setError('');
    if (Object.keys(faltan).length) return;

    setEnviando(true);
    try {
      const r = await iniciarSesion(datos.usuario, datos.contrasena);
      onEntrar(r.data);
    } catch (err) {
      setError(err.message);
      setDatos((d) => ({ ...d, contrasena: '' }));   // nunca se deja la contrasena escrita tras un fallo
      setEnviando(false);
    }
  }

  return (
    <div className="login-fondo">
      <FondoAnimado />
      <div className="login-cartas" aria-hidden="true">
        {['⚽', '🏆', '🎁'].map((e, i) => <span key={e} className={`login-carta login-carta-${i}`}>{e}</span>)}
      </div>
      <main className="login">
        <span className="logo-balon grande" aria-hidden="true">⚽</span>
        <p className="sobretitulo">Mundial Qatar 2022</p>
        <h1>Plantillas de jugadores</h1>
        <p className="login-sub">Inicia sesión para abrir sobres, llenar tu álbum y armar tus plantillas.</p>
        {aviso && <p className="aviso-sesion" role="status">{aviso}</p>}

        <form onSubmit={enviar} noValidate>
          <label className={`campo ${errores.usuario ? 'con-error' : ''}`}>
            Usuario
            <input value={datos.usuario} onChange={cambiar('usuario')} autoComplete="username"
                   autoCapitalize="none" spellCheck="false" autoFocus />
            {errores.usuario && <span className="error-campo">{errores.usuario}</span>}
          </label>
          <label className={`campo ${errores.contrasena ? 'con-error' : ''}`}>
            Contraseña
            <span className="con-boton">
              <input type={verContrasena ? 'text' : 'password'} value={datos.contrasena}
                     onChange={cambiar('contrasena')} autoComplete="current-password" />
              <button type="button" className="mini" onClick={() => setVerContrasena((v) => !v)}
                      aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                {verContrasena ? 'Ocultar' : 'Mostrar'}
              </button>
            </span>
            {errores.contrasena && <span className="error-campo">{errores.contrasena}</span>}
          </label>
          {error && <p className="error-general" role="alert">{error}</p>}
          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? 'Verificando…' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="login-nota">
          Hay tres roles: <strong>administrador</strong>, <strong>capturista</strong> y <strong>consultor</strong>.
          Cada uno ve solo las acciones que tiene permitidas.
        </p>
      </main>
    </div>
  );
}
