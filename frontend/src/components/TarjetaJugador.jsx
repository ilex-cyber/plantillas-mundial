const CLASE_POSICION = {
  Portero: 'pos-portero',
  Defensa: 'pos-defensa',
  Mediocampista: 'pos-medio',
  Delantero: 'pos-delantero',
};

// onEditar y onBaja solo llegan si el rol tiene el permiso; si no, el boton no se dibuja
export default function TarjetaJugador({ jugador, onEditar, onBaja }) {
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
      {(onEditar || onBaja) && (
        <div className="acciones-tarjeta">
          {onEditar && (
            <button type="button" className="mini" onClick={() => onEditar(jugador)}
                    aria-label={`Editar a ${jugador.nombre}`}>Editar</button>
          )}
          {onBaja && (
            <button type="button" className="mini peligro" onClick={() => onBaja(jugador)}
                    aria-label={`Dar de baja a ${jugador.nombre}`}>Baja</button>
          )}
        </div>
      )}
    </article>
  );
}
