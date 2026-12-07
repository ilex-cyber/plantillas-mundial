import AvatarJugador from '../AvatarJugador.jsx';
import Bandera from '../Bandera.jsx';
import { useInclinacion } from '../../hooks/useInclinacion.js';
import { ABREVIATURA, NOMBRE_RAREZA } from '../../utils/equipos.js';

// Estampa coleccionable: marco segun la rareza, valoracion, posicion, bandera y la imagen del jugador.
// Se inclina en 3D al pasar el puntero y tiene un brillo que sigue al cursor.
export default function CartaJugador({ jugador, tamano = 'normal', cantidad, nueva, onClick, inclinar = true, children }) {
  const tilt = useInclinacion(inclinar ? 12 : 0);
  const Etiqueta = onClick ? 'button' : 'div';
  return (
    <Etiqueta
      type={onClick ? 'button' : undefined}
      ref={tilt.ref}
      onPointerMove={inclinar ? tilt.onPointerMove : undefined}
      onPointerLeave={inclinar ? tilt.onPointerLeave : undefined}
      onClick={onClick}
      className={`carta carta-${jugador.rareza} carta-${tamano}`}
      aria-label={onClick ? `${jugador.nombre}, ${NOMBRE_RAREZA[jugador.rareza]} ${jugador.valoracion}` : undefined}
    >
      <span className="carta-marco">
        <span className="carta-cabeza">
          <span className="carta-media">{jugador.valoracion}</span>
          <span className="carta-pos">{ABREVIATURA[jugador.posicion]}</span>
          <Bandera pais={jugador.pais} titulo={jugador.equipo} className="carta-bandera" />
        </span>
        <span className="carta-imagen"><AvatarJugador jugador={jugador} /></span>
        <span className="carta-nombre">{jugador.nombre}</span>
        <span className="carta-pie">{jugador.equipo} · #{jugador.dorsal}</span>
        <span className="carta-rareza">{NOMBRE_RAREZA[jugador.rareza]}</span>
      </span>
      <span className="carta-brillo" aria-hidden="true" />
      {cantidad > 1 && <span className="carta-cantidad" title="Copias en tu álbum">×{cantidad}</span>}
      {nueva && <span className="carta-nueva">¡NUEVA!</span>}
      {children}
    </Etiqueta>
  );
}
