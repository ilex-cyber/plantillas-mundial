const CLASE_POSICION = {
  Portero: 'pos-portero',
  Defensa: 'pos-defensa',
  Mediocampista: 'pos-medio',
  Delantero: 'pos-delantero',
};

export default function TarjetaJugador({ jugador, onEditar }) {
  return (
    <article className="tarjeta">
      <div className="dorsal" aria-label={`Dorsal ${jugador.dorsal}`}>
        {jugador.dorsal}
      </div>
      <div className="datos">
        <h3>{jugador.nombre}</h3>
        <p className="equipo">{jugador.equipo}</p>
        <span className={`posicion ${CLASE_POSICION[jugador.posicion] ?? ''}`}>
          {jugador.posicion}
        </span>
      </div>
      <div className="acciones-tarjeta">
        <button type="button" className="mini" onClick={() => onEditar(jugador)}
                aria-label={`Editar a ${jugador.nombre}`}>Editar</button>
      </div>
    </article>
  );
}
