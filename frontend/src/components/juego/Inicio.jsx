import { useEffect, useMemo, useState } from 'react';
import { obtenerRanking } from '../../api/plantillaApi.js';
import { useContador } from '../../hooks/useContador.js';
import { useCuentaAtras } from '../../hooks/useCuentaAtras.js';
import CartaJugador from './CartaJugador.jsx';

function Cifra({ valor, etiqueta, sufijo = '', icono }) {
  const n = useContador(valor);
  return (
    <div className="cifra">
      <span className="cifra-icono" aria-hidden="true">{icono}</span>
      <span className="cifra-valor">{n}{sufijo}</span>
      <span className="cifra-etiqueta">{etiqueta}</span>
    </div>
  );
}

const MEDALLAS = ['🥇', '🥈', '🥉'];

// Pestaña de inicio: saludo, cifras animadas, las estrellas del torneo y el ranking de coleccionistas
export default function Inicio({ usuario, juego, equipos, puede, onIr }) {
  const { album, estado } = juego;
  const [ranking, setRanking] = useState([]);
  const restante = useCuentaAtras(estado?.proximo_reinicio);
  const jugar = puede('juego:jugar');

  useEffect(() => {
    if (!jugar) return undefined;
    const control = new AbortController();
    obtenerRanking(control.signal).then((r) => setRanking(r.data)).catch(() => {});
    return () => control.abort();
  }, [jugar, estado?.album.distintas]);

  const estrellas = useMemo(() => [...album].sort((a, b) => b.valoracion - a.valoracion).slice(0, 3), [album]);
  const cinta = useMemo(() => [...album].sort((a, b) => b.valoracion - a.valoracion).slice(0, 16), [album]);
  const porcentaje = estado ? Math.round((estado.album.distintas / Math.max(1, estado.album.total)) * 100) : 0;
  const primerNombre = usuario.nombre.split(' ')[0];

  return (
    <section className="vista-inicio">
      <div className="heroe">
        <div className="heroe-texto">
          <p className="sobretitulo">Mundial Qatar 2022 · Edición coleccionista</p>
          <h2 className="titulo-animado">Hola, {primerNombre}.<br /><span>Colecciona. Arma. Compite.</span></h2>
          <p className="heroe-sub">
            {jugar
              ? 'Abre sobres, completa tu álbum con los jugadores de las 10 selecciones, arma tus plantillas y mide su poder en partidos amistosos.'
              : 'Consulta las plantillas de las selecciones del Mundial Qatar 2022.'}
          </p>
          <div className="heroe-acciones">
            {jugar && (
              <button type="button" className="boton brillante grande" onClick={() => onIr('sobres')}>
                🎁 Abrir sobres {estado ? `(${estado.sobres.total})` : ''}
              </button>
            )}
            {jugar && <button type="button" className="boton translucido grande" onClick={() => onIr('album')}>Ver mi álbum</button>}
            {puede('jugadores:ver') && (
              <button type="button" className="boton translucido grande" onClick={() => onIr('selecciones')}>Ver selecciones</button>
            )}
          </div>
          {jugar && estado?.sobres.total === 0 && <p className="heroe-nota">Tus sobres gratis se recargan en {restante}</p>}
        </div>
        {estrellas.length === 3 && (
          <div className="heroe-cartas" aria-hidden="true">
            {estrellas.map((j, i) => (
              <div key={j.clave} className={`carta-flotante flotante-${i}`}>
                <CartaJugador jugador={j} inclinar={false} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="cifras">
        <Cifra icono="🌎" valor={equipos.length} etiqueta="Selecciones" />
        <Cifra icono="👟" valor={album.length || equipos.reduce((s, e) => s + e.jugadores, 0)} etiqueta="Jugadores" />
        {jugar && estado && <Cifra icono="📒" valor={porcentaje} sufijo="%" etiqueta="Tu álbum" />}
        {jugar && estado && <Cifra icono="🎁" valor={estado.sobres_abiertos} etiqueta="Sobres abiertos" />}
      </div>

      {cinta.length > 0 && (
        <div className="cinta" aria-label="Estrellas del torneo">
          <div className="cinta-pista">
            {[...cinta, ...cinta].map((j, i) => (
              <span key={`${j.clave}-${i}`} className={`cinta-item texto-${j.rareza}`}>
                ⚽ {j.nombre} <b>{j.valoracion}</b>
              </span>
            ))}
          </div>
        </div>
      )}

      {jugar && ranking.length > 0 && (
        <section className="panel-ranking">
          <h3>🏆 Ranking de coleccionistas</h3>
          <ol>
            {ranking.map((r, i) => (
              <li key={r.usuario} className={r.usuario === usuario.usuario ? 'soy-yo' : ''} style={{ '--d': `${i * 70}ms` }}>
                <span className="puesto-ranking">{MEDALLAS[i] ?? i + 1}</span>
                <span className="ranking-nombre">{r.nombre}{r.usuario === usuario.usuario && <small> (tú)</small>}</span>
                <span className="ranking-barra"><span style={{ width: `${(r.distintas / Math.max(1, estado?.album.total ?? 1)) * 100}%` }} /></span>
                <span className="ranking-cifra">{r.distintas} <small>estampas</small></span>
                <span className="ranking-leyendas" title="Leyendas">✦ {r.leyendas}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}
