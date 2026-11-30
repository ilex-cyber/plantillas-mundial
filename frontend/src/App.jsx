import { useState } from 'react';
import { usePlantilla } from './hooks/usePlantilla.js';
import Filtros from './components/Filtros.jsx';
import ResumenEquipo from './components/ResumenEquipo.jsx';
import TarjetaJugador from './components/TarjetaJugador.jsx';

export default function App() {
  const [filtros, setFiltros] = useState({ equipo: '', posicion: '' });
  const { equipos, jugadores, estado, error, reintentar } = usePlantilla(filtros);
  const equipoActual = equipos.find((e) => String(e.clave) === filtros.equipo);

  return (
    <div className="pagina">
      <header className="encabezado">
        <p className="sobretitulo">Mundial Qatar 2022 · HU01</p>
        <h1>Plantillas de jugadores</h1>
        <p>Consulta en tiempo real a PostgreSQL a través de la API REST.</p>
      </header>

      <main>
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
                  <TarjetaJugador key={j.clave} jugador={j} />
                ))}
              </section>
            )}
          </>
        )}
      </main>

      <footer className="pie">
        Datos servidos por <code>GET /api/jugadores</code> · Express + PostgreSQL 16
      </footer>
    </div>
  );
}
