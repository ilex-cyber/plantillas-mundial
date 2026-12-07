import { useMemo, useState } from 'react';
import Bandera from '../Bandera.jsx';
import Modal from '../Modal.jsx';
import CartaJugador from './CartaJugador.jsx';
import { useContador } from '../../hooks/useContador.js';
import { RAREZAS, NOMBRE_RAREZA, ABREVIATURA } from '../../utils/equipos.js';

const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString('es-MX', { dateStyle: 'long' }) : '');

// Anillo de progreso animado (SVG)
function Anillo({ valor, total }) {
  const porcentaje = total ? Math.round((valor / total) * 100) : 0;
  const mostrado = useContador(porcentaje);
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="anillo" role="img" aria-label={`Álbum completado al ${porcentaje}%`}>
      <svg viewBox="0 0 120 120">
        <defs>
          <linearGradient id="grad-anillo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f5c542" /><stop offset="1" stopColor="#ff4d8d" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} className="anillo-fondo" />
        <circle cx="60" cy="60" r={r} className="anillo-valor" stroke="url(#grad-anillo)"
                strokeDasharray={c} strokeDashoffset={c - (c * mostrado) / 100} />
      </svg>
      <span className="anillo-texto"><b>{mostrado}%</b><small>{valor}/{total}</small></span>
    </div>
  );
}

// Pestaña "Mi álbum": las estampas que tienes, las que te faltan (hueco con el dorsal) y repetidas
export default function Album({ juego, onIrASobres }) {
  const { album, estado } = juego;
  const [filtros, setFiltros] = useState({ equipo: '', rareza: '', ver: 'todas', texto: '' });
  const [detalle, setDetalle] = useState(null);

  const equipos = useMemo(() => {
    const mapa = new Map();
    for (const j of album) {
      if (!mapa.has(j.equipo)) mapa.set(j.equipo, { nombre: j.equipo, pais: j.pais, total: 0, tengo: 0 });
      const e = mapa.get(j.equipo);
      e.total++;
      if (j.cantidad > 0) e.tengo++;
    }
    return [...mapa.values()];
  }, [album]);

  const porRareza = useMemo(() => RAREZAS.map((r) => ({
    rareza: r,
    total: album.filter((j) => j.rareza === r).length,
    tengo: album.filter((j) => j.rareza === r && j.cantidad > 0).length,
  })), [album]);

  const visibles = album.filter((j) =>
    (!filtros.equipo || j.equipo === filtros.equipo)
    && (!filtros.rareza || j.rareza === filtros.rareza)
    && (filtros.ver === 'todas' || (filtros.ver === 'faltan' ? j.cantidad === 0 : filtros.ver === 'tengo' ? j.cantidad > 0 : j.cantidad > 1))
    && (!filtros.texto || j.nombre.toLowerCase().includes(filtros.texto.toLowerCase())));

  const grupos = equipos
    .map((e) => ({ ...e, jugadores: visibles.filter((j) => j.equipo === e.nombre) }))
    .filter((g) => g.jugadores.length > 0);
  const cambiar = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: f[campo] === valor && campo !== 'texto' ? (campo === 'ver' ? 'todas' : '') : valor }));

  return (
    <section className="vista-album">
      <header className="cabecera-album">
        <Anillo valor={estado?.album.distintas ?? 0} total={estado?.album.total ?? album.length} />
        <div className="cabecera-texto">
          <p className="sobretitulo">Mi álbum</p>
          <h2>{estado?.album.distintas === estado?.album.total ? '¡Álbum completo! 🏆' : 'Completa tu colección'}</h2>
          <div className="rarezas-resumen">
            {porRareza.map((r) => (
              <span key={r.rareza} className={`pastilla-rareza rareza-${r.rareza}`}>
                {NOMBRE_RAREZA[r.rareza]} <b>{r.tengo}/{r.total}</b>
              </span>
            ))}
            <span className="pastilla-rareza rareza-repetidas">Repetidas <b>{estado?.album.repetidas ?? 0}</b></span>
          </div>
        </div>
        <button type="button" className="boton brillante" onClick={onIrASobres}>
          Abrir sobres ({estado?.sobres.total ?? 0})
        </button>
      </header>

      <div className="filtros filtros-album">
        <label className="campo campo-buscar">
          <span>Buscar</span>
          <input type="search" value={filtros.texto} placeholder="Nombre del jugador"
                 onChange={(e) => cambiar('texto', e.target.value)} />
        </label>
        <div className="campo">
          <span>Mostrar</span>
          <div className="chips" role="group" aria-label="Mostrar">
            {[['todas', 'Todas'], ['tengo', 'Las tengo'], ['faltan', 'Me faltan'], ['repetidas', 'Repetidas']].map(([v, t]) => (
              <button key={v} type="button" className={filtros.ver === v ? 'chip activo' : 'chip'} onClick={() => cambiar('ver', v)}>{t}</button>
            ))}
          </div>
        </div>
        <div className="campo">
          <span>Rareza</span>
          <div className="chips" role="group" aria-label="Rareza">
            {RAREZAS.map((r) => (
              <button key={r} type="button" className={`chip chip-${r} ${filtros.rareza === r ? 'activo' : ''}`}
                      onClick={() => cambiar('rareza', r)}>{NOMBRE_RAREZA[r]}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="banderas-equipos" role="group" aria-label="Selección">
        {equipos.map((e) => (
          <button key={e.nombre} type="button" onClick={() => cambiar('equipo', e.nombre)}
                  className={`equipo-chip ${filtros.equipo === e.nombre ? 'activo' : ''} ${e.tengo === e.total ? 'completo' : ''}`}
                  title={`${e.nombre}: ${e.tengo} de ${e.total}`}>
            <Bandera pais={e.pais} titulo={e.nombre} />
            <span>{e.nombre}</span>
            <small>{e.tengo}/{e.total}</small>
          </button>
        ))}
      </div>

      {grupos.length === 0 && (
        <div className="estado vacio"><p>Ninguna estampa coincide con los filtros.</p></div>
      )}

      {grupos.map((g) => (
        <section key={g.nombre} className="pagina-album">
          <h3>
            <Bandera pais={g.pais} titulo={g.nombre} /> {g.nombre}
            <span className="progreso-equipo">
              <span className="barra-progreso"><span style={{ width: `${(g.tengo / g.total) * 100}%` }} /></span>
              {g.tengo}/{g.total}
            </span>
          </h3>
          <div className="rejilla-album">
            {g.jugadores.map((j, i) => (j.cantidad > 0 ? (
              <div key={j.clave} className="ranura aparece" style={{ '--d': `${i * 40}ms` }}>
                <CartaJugador jugador={j} tamano="chica" cantidad={j.cantidad} onClick={() => setDetalle(j)} />
              </div>
            ) : (
              <div key={j.clave} className="ranura hueco aparece" style={{ '--d': `${i * 40}ms` }}
                   aria-label={`Te falta ${j.nombre}`}>
                <span className="hueco-dorsal">{j.dorsal}</span>
                <span className="hueco-pos">{ABREVIATURA[j.posicion]}</span>
                <span className="hueco-nombre">{j.nombre}</span>
                <span className="hueco-signo">?</span>
              </div>
            )))}
          </div>
        </section>
      ))}

      {detalle && (
        <Modal etiqueta={`Estampa de ${detalle.nombre}`} onCerrar={() => setDetalle(null)} ancho="carta">
          <div className="detalle-carta">
            <CartaJugador jugador={detalle} tamano="grande" />
            <div className="detalle-datos">
              <h2>{detalle.nombre}</h2>
              <p>{detalle.posicion} · {detalle.equipo} · Dorsal {detalle.dorsal}</p>
              <dl>
                <div><dt>Valoración</dt><dd>{detalle.valoracion}</dd></div>
                <div><dt>Rareza</dt><dd>{NOMBRE_RAREZA[detalle.rareza]}</dd></div>
                <div><dt>Copias</dt><dd>{detalle.cantidad}</dd></div>
                <div><dt>Desde</dt><dd>{fecha(detalle.obtenida)}</dd></div>
              </dl>
              <button type="button" className="boton secundario" onClick={() => setDetalle(null)}>Cerrar</button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
