import { useCallback, useState } from 'react';
import { usePlantilla } from './hooks/usePlantilla.js';
import { crearJugador, actualizarJugador, eliminarJugador } from './api/plantillaApi.js';
import Filtros from './components/Filtros.jsx';
import ResumenEquipo from './components/ResumenEquipo.jsx';
import TarjetaJugador from './components/TarjetaJugador.jsx';
import FormularioJugador from './components/FormularioJugador.jsx';
import Aviso from './components/Aviso.jsx';
import ConfirmarBaja from './components/ConfirmarBaja.jsx';
import PanelUsuarios from './components/PanelUsuarios.jsx';

export default function App({ usuario, onSalir }) {
  // Los permisos vienen de la API. Ocultar un boton es comodidad para el usuario;
  // la seguridad real esta en la API, que vuelve a revisar el permiso en cada peticion.
  const puede = (permiso) => usuario.permisos.includes(permiso);
  const [vista, setVista] = useState('plantillas'); // plantillas | usuarios
  const [filtros, setFiltros] = useState({ equipo: '', posicion: '' });
  const { equipos, jugadores, estado, error, reintentar } = usePlantilla(filtros);
  const [formulario, setFormulario] = useState(null); // null | { modo: 'alta' } | { modo: 'edicion', jugador }
  const [aviso, setAviso] = useState('');
  const [porDarDeBaja, setPorDarDeBaja] = useState(null); // jugador pendiente de confirmar
  const cerrarAviso = useCallback(() => setAviso(''), []);
  const equipoActual = equipos.find((e) => String(e.clave) === filtros.equipo);
  const soloLectura = !puede('jugadores:crear') && !puede('jugadores:editar') && !puede('jugadores:eliminar');

  async function guardar(datos) {
    // Si la API rechaza los datos, la excepcion llega al formulario, que muestra los errores
    if (formulario.modo === 'edicion') {
      const r = await actualizarJugador(formulario.jugador.clave, datos);
      setAviso(`Cambios guardados: ${r.data.nombre} (${r.data.equipo}, dorsal ${r.data.dorsal})`);
    } else {
      const r = await crearJugador(datos);
      setAviso(`Jugador registrado: ${r.data.nombre} (${r.data.equipo}, dorsal ${r.data.dorsal})`);
    }
    setFormulario(null);
    reintentar();                                  // vuelve a consultar la plantilla en PostgreSQL
  }

  async function darDeBaja() {
    const r = await eliminarJugador(porDarDeBaja.clave); // si falla, la ventana muestra el error
    setPorDarDeBaja(null);
    setAviso(`Jugador dado de baja: ${r.data.nombre} (${r.data.equipo})`);
    reintentar();
  }

  return (
    <div className="pagina">
      <header className="encabezado">
        <div>
          <p className="sobretitulo">Mundial Qatar 2022</p>
          <h1>Plantillas de jugadores</h1>
          <p>Consulta y administración de plantillas sobre PostgreSQL a través de la API REST.</p>
        </div>
        <div className="sesion">
          <div className="usuario-actual">
            <span className="nombre-usuario">{usuario.nombre}</span>
            <span className={`rol rol-${usuario.rol}`}>{usuario.rol}</span>
          </div>
          <button type="button" className="boton translucido" onClick={onSalir}>Cerrar sesión</button>
        </div>
      </header>

      <nav className="barra">
        <div className="pestanas" role="tablist">
          <button type="button" role="tab" aria-selected={vista === 'plantillas'}
                  className={vista === 'plantillas' ? 'pestana activa' : 'pestana'}
                  onClick={() => setVista('plantillas')}>Plantillas</button>
          {puede('usuarios:ver') && (
            <button type="button" role="tab" aria-selected={vista === 'usuarios'}
                    className={vista === 'usuarios' ? 'pestana activa' : 'pestana'}
                    onClick={() => setVista('usuarios')}>Usuarios y permisos</button>
          )}
        </div>
        {vista === 'plantillas' && puede('jugadores:crear') && (
          <button type="button" className="boton" onClick={() => setFormulario({ modo: 'alta' })}>
            + Nuevo jugador
          </button>
        )}
      </nav>

      {vista === 'usuarios' ? (
        <main><PanelUsuarios /></main>
      ) : (
        <main>
          {soloLectura && (
            <p className="nota-rol" role="note">
              Modo consulta: tu rol (<strong>{usuario.rol}</strong>) puede ver las plantillas, pero no modificarlas.
            </p>
          )}
          <Filtros equipos={equipos} filtros={filtros} onCambio={setFiltros} />

          {estado === 'cargando' && (
            <div className="estado" role="status">
              <span className="girador" /> Consultando la plantilla…
            </div>
          )}

          {estado === 'error' && (
            <div className="estado error" role="alert">
              <p>No se pudo obtener la plantilla: {error}</p>
              <button type="button" onClick={reintentar}>Reintentar</button>
            </div>
          )}

          {estado === 'listo' && (
            <>
              <ResumenEquipo equipo={equipoActual} total={jugadores.length} />
              {jugadores.length === 0 ? (
                <div className="estado vacio">
                  <p>No hay jugadores registrados con este filtro.</p>
                  <p className="ayuda">Prueba con otra posición o con otra selección.</p>
                </div>
              ) : (
                <section className="rejilla">
                  {jugadores.map((j) => (
                    <TarjetaJugador
                      key={j.clave} jugador={j}
                      onEditar={puede('jugadores:editar') ? (jugador) => setFormulario({ modo: 'edicion', jugador }) : undefined}
                      onBaja={puede('jugadores:eliminar') ? setPorDarDeBaja : undefined}
                    />
                  ))}
                </section>
              )}
            </>
          )}
        </main>
      )}

      {formulario && (
        <FormularioJugador
          key={formulario.jugador?.clave ?? 'nuevo'}
          equipos={equipos}
          jugador={formulario.jugador}
          equipoInicial={filtros.equipo}
          onGuardar={guardar}
          onCancelar={() => setFormulario(null)}
        />
      )}
      {porDarDeBaja && (
        <ConfirmarBaja jugador={porDarDeBaja} onConfirmar={darDeBaja} onCancelar={() => setPorDarDeBaja(null)} />
      )}
      <Aviso mensaje={aviso} onCerrar={cerrarAviso} />

      <footer className="pie">
        API REST <code>/api</code> · Express + PostgreSQL 16 · Sesión con JWT en cookie httpOnly
      </footer>
    </div>
  );
}
