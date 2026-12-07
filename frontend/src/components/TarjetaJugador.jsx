import AvatarJugador from './AvatarJugador.jsx';
import Bandera from './Bandera.jsx';
import { useInclinacion } from '../hooks/useInclinacion.js';
import { NOMBRE_RAREZA } from '../utils/equipos.js';

const CLASE_POSICION = {
  Portero: 'pos-portero',
  Defensa: 'pos-defensa',
  Mediocampista: 'pos-medio',
  Delantero: 'pos-delantero',
};

// Tarjeta de un jugador en la vista de selecciones. Cada jugador tiene imagen: su foto si se subio,
// o su avatar ilustrado con la camiseta y el dorsal de su seleccion.
// onEditar, onBaja y onFoto solo llegan si el rol tiene el permiso; si no, el boton no se dibuja.
export default function TarjetaJugador({ jugador, onEditar, onBaja, onFoto, indice = 0 }) {
  const tilt = useInclinacion(6);
  return (
    <article ref={tilt.ref} onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}
             className={`tarjeta tarjeta-${jugador.rareza ?? 'bronce'} aparece`} style={{ '--d': `${Math.min(indice, 20) * 35}ms` }}>
      <div className="tarjeta-imagen">
        <AvatarJugador jugador={jugador} />
        {jugador.valoracion && (
          <span className={`tarjeta-media media-${jugador.rareza}`} title={NOMBRE_RAREZA[jugador.rareza]}>{jugador.valoracion}</span>
        )}
      </div>
      <div className="datos">
        <h3>{jugador.nombre}</h3>
        <p className="equipo">
          {jugador.pais && <Bandera pais={jugador.pais} titulo={jugador.equipo} />} {jugador.equipo}
          <span className="dorsal-chico" aria-label={`Dorsal ${jugador.dorsal}`}>#{jugador.dorsal}</span>
        </p>
        <span className={`posicion ${CLASE_POSICION[jugador.posicion] ?? ''}`}>
          {jugador.posicion}
        </span>
      </div>
      {(onEditar || onBaja || onFoto) && (
        <div className="acciones-tarjeta">
          {onFoto && (
            <button type="button" className="mini" onClick={() => onFoto(jugador)}
                    aria-label={`Cambiar la foto de ${jugador.nombre}`}>📷</button>
          )}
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
      <span className="tarjeta-brillo" aria-hidden="true" />
    </article>
  );
}
