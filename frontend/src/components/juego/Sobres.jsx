import { useState } from 'react';
import { abrirSobre, canjearRepetidas } from '../../api/plantillaApi.js';
import { useCuentaAtras } from '../../hooks/useCuentaAtras.js';
import { lanzarConfeti } from '../../utils/confeti.js';
import { NOMBRE_RAREZA } from '../../utils/equipos.js';
import CartaJugador from './CartaJugador.jsx';

const COLORES_RAREZA = {
  leyenda: ['#a78bfa', '#22d3ee', '#f5c542', '#ff4d8d', '#ffffff'],
  oro: ['#f5c542', '#ffe08a', '#ffffff', '#ffb703'],
};

// Pestaña "Sobres": abrir un sobre es una pequeña ceremonia. El sobre tiembla, se rasga,
// salen 5 cartas boca abajo y cada una se voltea al tocarla. Las mejores llegan al final.
export default function Sobres({ juego, onAviso }) {
  const { estado, setEstado, recargar } = juego;
  const [fase, setFase] = useState('listo');     // listo | abriendo | revelando
  const [cartas, setCartas] = useState([]);
  const [volteadas, setVolteadas] = useState(new Set());
  const [error, setError] = useState('');
  const [canjeando, setCanjeando] = useState(false);
  const restante = useCuentaAtras(estado?.proximo_reinicio);

  if (!estado) return null;
  const disponibles = estado.sobres.total;
  const todasVolteadas = cartas.length > 0 && volteadas.size === cartas.length;

  async function abrir() {
    if (fase === 'abriendo' || disponibles === 0) return;
    setError('');
    setFase('abriendo');
    try {
      const [r] = await Promise.all([abrirSobre(), new Promise((ok) => setTimeout(ok, 1300))]);
      setCartas(r.data.cartas);
      setVolteadas(new Set());
      setEstado(r.data.estado);
      setFase('revelando');
      recargar();
    } catch (err) {
      setError(err.message);
      setFase('listo');
    }
  }

  function voltear(i) {
    if (volteadas.has(i)) return;
    const carta = cartas[i];
    setVolteadas((v) => new Set(v).add(i));
    if (COLORES_RAREZA[carta.rareza]) {
      setTimeout(() => lanzarConfeti({ colores: COLORES_RAREZA[carta.rareza], cantidad: carta.rareza === 'leyenda' ? 260 : 120 }), 350);
    }
  }

  function voltearTodas() {
    cartas.map((_, i) => i).filter((i) => !volteadas.has(i))
      .forEach((i, orden) => setTimeout(() => voltear(i), orden * 260));
  }

  async function canjear() {
    setCanjeando(true);
    try {
      const r = await canjearRepetidas();
      setEstado(r.data.estado);
      onAviso(`¡Canje listo! Entregaste ${r.data.entregadas.reduce((s, e) => s + e.cantidad, 0)} repetidas y ganaste 1 sobre extra`);
      recargar();
    } catch (err) {
      onAviso(err.message);
    } finally {
      setCanjeando(false);
    }
  }

  return (
    <section className="vista-sobres">
      <header className="titulo-seccion">
        <div>
          <p className="sobretitulo">Sobres de estampas</p>
          <h2>Abre un sobre y descubre a tus jugadores</h2>
          <p className="ayuda">
            Cada sobre trae {estado.cartas_por_sobre} jugadores distintos y el último siempre es <b>plata o mejor</b>.
            Tienes {estado.sobres.por_dia} sobres gratis al día.
          </p>
        </div>
        <div className="contador-sobres" aria-live="polite">
          <span className="numero-grande">{disponibles}</span>
          <span>sobre{disponibles === 1 ? '' : 's'} disponible{disponibles === 1 ? '' : 's'}</span>
          <small>{estado.sobres.diarios} del día · {estado.sobres.extra} extra</small>
        </div>
      </header>

      {error && <p className="error-general" role="alert">{error}</p>}

      {fase !== 'revelando' ? (
        <div className="mesa-sobre">
          <div className="pila-sobres" aria-hidden="true">
            {Array.from({ length: Math.min(4, Math.max(0, disponibles - 1)) }, (_, i) => (
              <span key={i} className="sobre-fantasma" style={{ '--i': i + 1 }} />
            ))}
          </div>
          <button
            type="button"
            className={`sobre ${fase === 'abriendo' ? 'abriendo' : ''} ${disponibles === 0 ? 'agotado' : ''}`}
            onClick={abrir}
            disabled={disponibles === 0 || fase === 'abriendo'}
            aria-label={disponibles === 0 ? 'No tienes sobres disponibles' : 'Abrir sobre'}
          >
            <span className="sobre-tira" />
            <span className="sobre-cuerpo">
              <span className="sobre-balon">⚽</span>
              <span className="sobre-titulo">MUNDIAL</span>
              <span className="sobre-sub">QATAR 2022 · ÁLBUM OFICIAL DEL EQUIPO</span>
              <span className="sobre-cartas">{estado.cartas_por_sobre} ESTAMPAS</span>
            </span>
            <span className="sobre-destello" />
          </button>
          <p className="indicacion">
            {fase === 'abriendo' ? 'Rasgando el sobre…'
              : disponibles === 0 ? `Sin sobres. Se recargan en ${restante}` : 'Toca el sobre para abrirlo'}
          </p>
        </div>
      ) : (
        <div className="revelacion">
          <div className="abanico">
            {cartas.map((c, i) => (
              <button
                key={c.clave}
                type="button"
                className={`volteable ${volteadas.has(i) ? 'volteada' : ''} brillo-${c.rareza}`}
                style={{ '--i': i, '--n': cartas.length }}
                onClick={() => voltear(i)}
                aria-label={volteadas.has(i) ? `${c.nombre}, ${NOMBRE_RAREZA[c.rareza]}` : `Voltear carta ${i + 1}`}
              >
                <span className="volteable-interior">
                  <span className="cara cara-trasera"><span className="dorso-logo">⚽</span></span>
                  <span className="cara cara-frontal">
                    <CartaJugador jugador={c} nueva={c.nueva} inclinar={false} />
                  </span>
                </span>
              </button>
            ))}
          </div>
          <div className="acciones-revelacion">
            {!todasVolteadas && (
              <button type="button" className="boton secundario" onClick={voltearTodas}>Revelar todas</button>
            )}
            {todasVolteadas && (
              <p className="resumen-sobre">
                {cartas.filter((c) => c.nueva).length} nueva(s) para tu álbum ·{' '}
                {cartas.filter((c) => !c.nueva).length} repetida(s)
              </p>
            )}
            {todasVolteadas && disponibles > 0 && (
              <button type="button" className="boton brillante" onClick={() => setFase('listo')}>
                Abrir otro sobre ({disponibles})
              </button>
            )}
            {todasVolteadas && disponibles === 0 && (
              <button type="button" className="boton secundario" onClick={() => setFase('listo')}>Volver</button>
            )}
          </div>
        </div>
      )}

      <aside className="panel-canje">
        <div>
          <h3>Canje de repetidas</h3>
          <p>
            Entrega <b>{estado.canje.repetidas_por_sobre}</b> estampas repetidas (las de menor valoración) y recibe
            un sobre extra. Tienes <b>{estado.album.repetidas}</b> repetida{estado.album.repetidas === 1 ? '' : 's'}.
          </p>
          <div className="barra-progreso" role="progressbar" aria-valuemin={0}
               aria-valuemax={estado.canje.repetidas_por_sobre} aria-valuenow={Math.min(estado.album.repetidas, estado.canje.repetidas_por_sobre)}
               aria-label="Repetidas para el siguiente canje">
            <span style={{ width: `${Math.min(100, (estado.album.repetidas / estado.canje.repetidas_por_sobre) * 100)}%` }} />
          </div>
        </div>
        <button type="button" className="boton" onClick={canjear} disabled={!estado.canje.disponible || canjeando}>
          {canjeando ? 'Canjeando…' : 'Canjear por 1 sobre'}
        </button>
      </aside>
    </section>
  );
}
