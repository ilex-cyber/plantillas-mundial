import { useCallback, useState } from 'react';
import { usePlantilla } from './hooks/usePlantilla.js';
import { useJuego } from './hooks/useJuego.js';
import { crearJugador, actualizarJugador, eliminarJugador } from './api/plantillaApi.js';
import { iniciales } from './utils/equipos.js';
import Filtros from './components/Filtros.jsx';
import ResumenEquipo from './components/ResumenEquipo.jsx';
import TarjetaJugador from './components/TarjetaJugador.jsx';
import FormularioJugador from './components/FormularioJugador.jsx';
import Aviso from './components/Aviso.jsx';
import ConfirmarBaja from './components/ConfirmarBaja.jsx';
import SubirFoto from './components/SubirFoto.jsx';
import PanelAdministracion from './components/admin/PanelAdministracion.jsx';
import Inicio from './components/juego/Inicio.jsx';
import Album from './components/juego/Album.jsx';
import Sobres from './components/juego/Sobres.jsx';
import Plantillas from './components/juego/Plantillas.jsx';
import FondoAnimado from './components/FondoAnimado.jsx';

export default function App({ usuario, onSalir }) {
  // Los permisos vienen de la API. Ocultar un boton es comodidad para el usuario;
  // la seguridad real esta en la API, que vuelve a revisar el permiso en cada peticion.
  const puede = useCallback((permiso) => usuario.permisos.includes(permiso), [usuario.permisos]);
  const verJugadores = puede('jugadores:ver');
  const jugar = puede('juego:jugar');

  const pestanas = [
    { id: 'inicio', texto: 'Inicio', icono: '🏟️', visible: true },
    { id: 'selecciones', texto: 'Selecciones', icono: '🌎', visible: verJugadores },
    { id: 'album', texto: 'Mi álbum', icono: '📒', visible: jugar },
    { id: 'sobres', texto: 'Sobres', icono: '🎁', visible: jugar },
    { id: 'plantillas', texto: 'Mis plantillas', icono: '📋', visible: jugar },
    { id: 'usuarios', texto: 'Usuarios y permisos', icono: '🛡️', visible: puede('usuarios:ver') },
  ].filter((p) => p.visible);

  const [vista, setVista] = useState('inicio');
  const [filtros, setFiltros] = useState({ equipo: '', posicion: '' });
  const { equipos, jugadores, estado, error, reintentar } = usePlantilla(verJugadores ? filtros : null);
  const juego = useJuego(jugar);
  const [formulario, setFormulario] = useState(null); // null | { modo: 'alta' } | { modo: 'edicion', jugador }
  const [aviso, setAviso] = useState('');
  const [porDarDeBaja, setPorDarDeBaja] = useState(null); // jugador pendiente de confirmar
  const [foto, setFoto] = useState(null);                 // jugador cuya foto se cambia
  const cerrarAviso = useCallback(() => setAviso(''), []);
  const equipoActual = equipos.find((e) => String(e.clave) === filtros.equipo);
  const soloLectura = !puede('jugadores:crear') && !puede('jugadores:editar') && !puede('jugadores:eliminar');

  // Un cambio en los jugadores tambien cambia el album (nombres, valoraciones, fotos)
  const refrescarTodo = useCallback(() => {
    reintentar();
    if (jugar) juego.recargar();
  }, [reintentar, jugar, juego]);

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
    refrescarTodo();                               // vuelve a consultar la plantilla en PostgreSQL
  }

  async function darDeBaja() {
    const r = await eliminarJugador(porDarDeBaja.clave); // si falla, la ventana muestra el error
    setPorDarDeBaja(null);
    setAviso(`Jugador dado de baja: ${r.data.nombre} (${r.data.equipo})`);
    refrescarTodo();
  }

  const sobres = juego.estado?.sobres.total ?? 0;

  return (
    <div className="app">
      <FondoAnimado />
      <header className="barra-superior">
        <div className="marca">
          <span className="logo-balon" aria-hidden="true">⚽</span>
          <span className="marca-texto"><b>Plantillas</b> Mundial <small>Qatar 2022</small></span>
        </div>
        <nav className="pestanas" role="tablist" aria-label="Secciones">
          {pestanas.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={vista === p.id}
                    className={vista === p.id ? 'pestana activa' : 'pestana'} onClick={() => setVista(p.id)}>
              <span className="pestana-icono" aria-hidden="true">{p.icono}</span>
              <span className="pestana-texto">{p.texto}</span>
              {p.id === 'sobres' && sobres > 0 && <span className="insignia" aria-label={`${sobres} disponibles`}>{sobres}</span>}
            </button>
          ))}
        </nav>
        <div className="sesion">
          <span className={`inicial rol-fondo-${usuario.rol}`} aria-hidden="true">{iniciales(usuario.nombre)}</span>
          <div className="usuario-actual">
            <span className="nombre-usuario">{usuario.nombre}</span>
            <span className={`rol rol-${usuario.rol}`}>{usuario.rol}</span>
          </div>
          <button type="button" className="boton translucido" onClick={onSalir}>Cerrar sesión</button>
        </div>
      </header>

      <main className="pagina" key={vista}>
        {vista === 'inicio' && (
          <Inicio usuario={usuario} juego={juego} equipos={equipos} puede={puede} onIr={setVista} />
        )}

        {vista === 'usuarios' && <PanelAdministracion usuario={usuario} puede={puede} onAviso={setAviso} />}

        {jugar && juego.carga === 'cargando' && ['album', 'sobres', 'plantillas'].includes(vista) && (
          <div className="estado" role="status"><span className="girador" /> Abriendo tu álbum…</div>
        )}
        {jugar && juego.carga === 'error' && ['album', 'sobres', 'plantillas'].includes(vista) && (
          <div className="estado error" role="alert">
            <p>No se pudo cargar el álbum: {juego.error}</p>
            <button type="button" onClick={juego.recargar}>Reintentar</button>
          </div>
        )}
        {juego.carga === 'listo' && vista === 'album' && <Album juego={juego} onIrASobres={() => setVista('sobres')} />}
        {juego.carga === 'listo' && vista === 'sobres' && <Sobres juego={juego} onAviso={setAviso} />}
        {juego.carga === 'listo' && vista === 'plantillas' && (
          <Plantillas juego={juego} onAviso={setAviso} onIrASobres={() => setVista('sobres')} />
        )}

        {vista === 'selecciones' && (
          <>
            <header className="titulo-seccion">
              <div>
                <p className="sobretitulo">Selecciones</p>
                <h2>Plantillas de jugadores</h2>
                <p className="ayuda">Consulta y administración de plantillas sobre PostgreSQL a través de la API REST.</p>
              </div>
              {puede('jugadores:crear') && (
                <button type="button" className="boton brillante" onClick={() => setFormulario({ modo: 'alta' })}>
                  + Nuevo jugador
                </button>
              )}
            </header>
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
                    {jugadores.map((j, i) => (
                      <TarjetaJugador
                        key={j.clave} jugador={j} indice={i}
                        onEditar={puede('jugadores:editar') ? (jugador) => setFormulario({ modo: 'edicion', jugador }) : undefined}
                        onBaja={puede('jugadores:eliminar') ? setPorDarDeBaja : undefined}
                        onFoto={puede('jugadores:editar') ? setFoto : undefined}
                      />
                    ))}
                  </section>
                )}
              </>
            )}
          </>
        )}
      </main>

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
      {foto && (
        <SubirFoto jugador={foto} onCancelar={() => setFoto(null)}
                   onListo={(_, mensaje) => { setFoto(null); setAviso(mensaje); refrescarTodo(); }} />
      )}
      <Aviso mensaje={aviso} onCerrar={cerrarAviso} />

      <footer className="pie">
        API REST <code>/api</code> · Express + PostgreSQL · Sesión con JWT en cookie httpOnly
      </footer>
    </div>
  );
}
