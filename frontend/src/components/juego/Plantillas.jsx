import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  obtenerMisPlantillas, crearMiPlantilla, actualizarMiPlantilla, eliminarMiPlantilla,
} from '../../api/plantillaApi.js';
import { FORMACIONES, NOMBRES_FORMACION, evaluarPlantilla, rendimiento } from '../../utils/plantilla.js';
import { ABREVIATURA } from '../../utils/equipos.js';
import { useContador } from '../../hooks/useContador.js';
import AvatarJugador from '../AvatarJugador.jsx';
import Bandera from '../Bandera.jsx';
import Confirmar from '../Confirmar.jsx';
import Partido from './Partido.jsx';

const POSICIONES = ['Portero', 'Defensa', 'Mediocampista', 'Delantero'];
const nueva = () => ({ clave: null, nombre: 'Mi plantilla', formacion: '4-3-3', puestos: {} });

function Medidor({ etiqueta, valor, maximo = 100, clase }) {
  const mostrado = useContador(valor);
  return (
    <div className={`medidor ${clase ?? ''}`}>
      <span className="medidor-valor">{mostrado}</span>
      <span className="medidor-etiqueta">{etiqueta}</span>
      <span className="barra-progreso"><span style={{ width: `${Math.min(100, (valor / maximo) * 100)}%` }} /></span>
    </div>
  );
}

// Pestaña "Mis plantillas": arma alineaciones con los jugadores de tu álbum, sobre una cancha,
// arrastrando o tocando. Calcula media, química y poder, y permite jugar amistosos.
export default function Plantillas({ juego, onAviso, onIrASobres }) {
  const { album } = juego;
  const [lista, setLista] = useState([]);
  const [carga, setCarga] = useState('cargando');
  const [editor, setEditor] = useState(null);
  const [seleccionado, setSeleccionado] = useState(null);
  const [filtro, setFiltro] = useState({ posicion: '', texto: '' });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [porEliminar, setPorEliminar] = useState(null);
  const [partido, setPartido] = useState(null);
  const [rival, setRival] = useState('');

  const mapa = useMemo(() => Object.fromEntries(album.map((j) => [j.clave, j])), [album]);
  const coleccion = useMemo(() => album.filter((j) => j.cantidad > 0), [album]);
  const selecciones = useMemo(() => {
    const grupos = {};
    for (const j of album) (grupos[j.equipo] ??= { nombre: j.equipo, pais: j.pais, jugadores: [] }).jugadores.push(j);
    return Object.values(grupos).map((g) => {
      const mejores = [...g.jugadores].sort((a, b) => b.valoracion - a.valoracion).slice(0, 11);
      return { ...g, poder: Math.round((mejores.reduce((s, j) => s + j.valoracion, 0) / mejores.length) * 0.97) };
    });
  }, [album]);

  useEffect(() => {
    const control = new AbortController();
    obtenerMisPlantillas(control.signal)
      .then((r) => { setLista(r.data); setCarga('listo'); })
      .catch((e) => e.name !== 'AbortError' && setCarga('error'));
    return () => control.abort();
  }, []);

  const abrir = useCallback((p) => {
    setErrores({});
    setSeleccionado(null);
    setEditor(p ? {
      clave: p.clave, nombre: p.nombre, formacion: p.formacion,
      puestos: Object.fromEntries(p.puestos.filter((x) => mapa[x.jugador]?.cantidad > 0).map((x) => [x.puesto, x.jugador])),
    } : nueva());
  }, [mapa]);

  if (carga === 'cargando') return <div className="estado" role="status"><span className="girador" /> Cargando tus plantillas…</div>;
  if (carga === 'error') return <div className="estado error" role="alert">No se pudieron cargar tus plantillas.</div>;

  if (coleccion.length === 0) {
    return (
      <div className="estado vacio grande">
        <p className="emoji-grande">🃏</p>
        <p>Todavía no tienes jugadores para armar una plantilla.</p>
        <button type="button" className="boton brillante" onClick={onIrASobres}>Abrir mi primer sobre</button>
      </div>
    );
  }

  const evaluacion = editor ? evaluarPlantilla(editor.formacion, editor.puestos, mapa) : null;
  const usados = new Set(editor ? Object.values(editor.puestos) : []);
  const lugares = editor ? FORMACIONES[editor.formacion] : [];
  const banco = coleccion
    .filter((j) => (!filtro.posicion || j.posicion === filtro.posicion)
      && (!filtro.texto || j.nombre.toLowerCase().includes(filtro.texto.toLowerCase())))
    .sort((a, b) => b.valoracion - a.valoracion);

  const cambiarEditor = (cambios) => setEditor((e) => ({ ...e, ...cambios }));

  // Coloca un jugador en un puesto; si ya estaba en otro, intercambia los lugares
  function colocar(indice, clave) {
    setEditor((e) => {
      const puestos = { ...e.puestos };
      const anterior = Object.keys(puestos).find((k) => puestos[k] === clave);
      const ocupante = puestos[indice];
      if (anterior !== undefined) {
        if (ocupante !== undefined) puestos[anterior] = ocupante; else delete puestos[anterior];
      }
      puestos[indice] = clave;
      return { ...e, puestos };
    });
    setSeleccionado(null);
  }

  function quitar(indice) {
    setEditor((e) => {
      const puestos = { ...e.puestos };
      delete puestos[indice];
      return { ...e, puestos };
    });
  }

  // Al cambiar de formacion cada quien busca primero un puesto de su posicion; el resto ocupa
  // los huecos que queden (sin poner a un portero en el campo ni a un jugador de campo en la porteria)
  function cambiarFormacion(formacion) {
    setEditor((e) => {
      const nuevosLugares = FORMACIONES[formacion];
      const nuevos = {};
      const pendientes = Object.values(e.puestos);
      nuevosLugares.forEach(([pos], i) => {
        const k = pendientes.findIndex((c) => mapa[c]?.posicion === pos);
        if (k >= 0) nuevos[i] = pendientes.splice(k, 1)[0];
      });
      nuevosLugares.forEach(([pos], i) => {
        if (nuevos[i] !== undefined || pendientes.length === 0) return;
        const k = pendientes.findIndex((c) => (mapa[c]?.posicion === 'Portero') === (pos === 'Portero'));
        if (k >= 0) nuevos[i] = pendientes.splice(k, 1)[0];
      });
      return { ...e, formacion, puestos: nuevos };
    });
  }

  // Llena los puestos vacios con los mejores jugadores disponibles de la posicion correcta
  function autocompletar() {
    setEditor((e) => {
      const puestos = { ...e.puestos };
      const ocupados = new Set(Object.values(puestos));
      const lugaresF = FORMACIONES[e.formacion];
      const mejor = (filtroJ) => coleccion.filter((j) => !ocupados.has(j.clave) && filtroJ(j))
        .sort((a, b) => b.valoracion - a.valoracion)[0];
      lugaresF.forEach(([pos], i) => {
        if (puestos[i] !== undefined) return;
        const j = mejor((x) => x.posicion === pos)
          ?? mejor((x) => (x.posicion === 'Portero') === (pos === 'Portero'));
        if (j) { puestos[i] = j.clave; ocupados.add(j.clave); }
      });
      return { ...e, puestos };
    });
  }

  async function guardar() {
    setGuardando(true);
    setErrores({});
    const datos = {
      nombre: editor.nombre,
      formacion: editor.formacion,
      puestos: Object.entries(editor.puestos).map(([puesto, jugador]) => ({ puesto: Number(puesto), jugador })),
    };
    try {
      const r = editor.clave ? await actualizarMiPlantilla(editor.clave, datos) : await crearMiPlantilla(datos);
      setLista((l) => [r.data, ...l.filter((p) => p.clave !== r.data.clave)]);
      setEditor((e) => ({ ...e, clave: r.data.clave, nombre: r.data.nombre }));
      onAviso(`${r.mensaje}: ${r.data.nombre}`);
    } catch (err) {
      setErrores({ ...(err.errores ?? {}), general: err.message });
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar() {
    await eliminarMiPlantilla(porEliminar.clave);
    setLista((l) => l.filter((p) => p.clave !== porEliminar.clave));
    if (editor?.clave === porEliminar.clave) setEditor(null);
    onAviso(`Plantilla eliminada: ${porEliminar.nombre}`);
    setPorEliminar(null);
  }

  function jugar() {
    const opciones = selecciones;
    const elegido = opciones.find((s) => s.nombre === rival) ?? opciones[Math.floor(Math.random() * opciones.length)];
    const jugadores = Object.values(editor.puestos).map((c) => mapa[c]).filter(Boolean);
    setPartido({
      local: { nombre: editor.nombre, poder: evaluacion.poder, jugadores },
      visitante: { nombre: elegido.nombre, pais: elegido.pais, poder: elegido.poder, jugadores: elegido.jugadores },
    });
  }

  return (
    <section className="vista-plantillas">
      <header className="titulo-seccion">
        <div>
          <p className="sobretitulo">Mis plantillas</p>
          <h2>Arma tu once ideal con las estampas de tu álbum</h2>
          <p className="ayuda">Arrastra un jugador a la cancha o toca un puesto y luego al jugador. Respetar posiciones y juntar compañeros de selección sube la química.</p>
        </div>
        <button type="button" className="boton brillante" onClick={() => abrir(null)}>+ Nueva plantilla</button>
      </header>

      {lista.length > 0 && (
        <div className="lista-plantillas">
          {lista.map((p) => {
            const ev = evaluarPlantilla(p.formacion, Object.fromEntries(p.puestos.map((x) => [x.puesto, x.jugador])), mapa);
            return (
              <article key={p.clave} className={`ficha-plantilla ${editor?.clave === p.clave ? 'activa' : ''}`}>
                <button type="button" className="ficha-abrir" onClick={() => abrir(p)} aria-label={`Abrir plantilla ${p.nombre}`}>
                  <strong>{p.nombre}</strong>
                  <span>{p.formacion} · {ev.completos}/11</span>
                  <span className="ficha-poder">{ev.poder}</span>
                </button>
                <button type="button" className="mini peligro" onClick={() => setPorEliminar(p)}
                        aria-label={`Eliminar plantilla ${p.nombre}`}>×</button>
              </article>
            );
          })}
        </div>
      )}

      {!editor ? (
        <div className="estado vacio grande">
          <p className="emoji-grande">📋</p>
          <p>{lista.length ? 'Elige una plantilla para editarla o crea una nueva.' : 'Crea tu primera plantilla.'}</p>
          <button type="button" className="boton" onClick={() => abrir(null)}>Crear plantilla</button>
        </div>
      ) : (
        <div className="editor-plantilla">
          <div className="columna-cancha">
            <div className="barra-editor">
              <label className={`campo ${errores.nombre ? 'con-error' : ''}`}>
                <span>Nombre</span>
                <input value={editor.nombre} maxLength={40} onChange={(e) => cambiarEditor({ nombre: e.target.value })} />
                {errores.nombre && <span className="error-campo" role="alert">{errores.nombre}</span>}
              </label>
              <div className="campo">
                <span>Formación</span>
                <div className="chips" role="group" aria-label="Formación">
                  {NOMBRES_FORMACION.map((f) => (
                    <button key={f} type="button" className={editor.formacion === f ? 'chip activo' : 'chip'}
                            onClick={() => cambiarFormacion(f)}>{f}</button>
                  ))}
                </div>
              </div>
            </div>

            <div className="cancha" role="group" aria-label={`Cancha con formación ${editor.formacion}`}>
              <div className="cancha-lineas" aria-hidden="true"><span /><span /><span /><span /></div>
              {lugares.map(([pos, x, y], i) => {
                const j = mapa[editor.puestos[i]];
                const fuera = j && j.posicion !== pos;
                return (
                  <div key={`${editor.formacion}-${i}`} className={`puesto ${j ? 'ocupado' : 'vacio'} ${seleccionado === i ? 'seleccionado' : ''} ${fuera ? 'fuera' : ''}`}
                       style={{ left: `${x}%`, top: `${y}%`, '--d': `${i * 30}ms` }}
                       onDragOver={(e) => e.preventDefault()}
                       onDrop={(e) => { e.preventDefault(); const c = Number(e.dataTransfer.getData('text/plain')); if (c) colocar(i, c); }}>
                    <button type="button" className="puesto-boton" draggable={Boolean(j)}
                            onDragStart={(e) => j && e.dataTransfer.setData('text/plain', String(j.clave))}
                            onClick={() => setSeleccionado(seleccionado === i ? null : i)}
                            aria-label={j ? `${ABREVIATURA[pos]}: ${j.nombre}` : `Puesto vacío de ${pos}`}>
                      {j ? (
                        <>
                          <span className={`puesto-avatar borde-${j.rareza}`}><AvatarJugador jugador={j} /></span>
                          <span className="puesto-media">{rendimiento(j, pos)}</span>
                          <span className="puesto-nombre">{j.nombre.split(' ').at(-1)}</span>
                        </>
                      ) : (
                        <span className="puesto-mas">+<small>{ABREVIATURA[pos]}</small></span>
                      )}
                    </button>
                    {j && (
                      <button type="button" className="puesto-quitar" onClick={() => quitar(i)} aria-label={`Quitar a ${j.nombre}`}>×</button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="medidores">
              <Medidor etiqueta="Media" valor={evaluacion.media} maximo={99} />
              <Medidor etiqueta="Química" valor={evaluacion.quimica} clase="quimica" />
              <Medidor etiqueta="Poder" valor={evaluacion.poder} maximo={99} clase="poder" />
              <div className="medidor"><span className="medidor-valor">{evaluacion.completos}/11</span><span className="medidor-etiqueta">Titulares</span></div>
            </div>

            {errores.general && <p className="error-general" role="alert">{errores.general}</p>}
            <div className="acciones acciones-editor">
              <button type="button" className="boton secundario" onClick={autocompletar}>✨ Autocompletar</button>
              <button type="button" className="boton" onClick={guardar} disabled={guardando}>
                {guardando ? 'Guardando…' : editor.clave ? 'Guardar cambios' : 'Guardar plantilla'}
              </button>
            </div>
            <div className="jugar-amistoso">
              <label className="campo">
                <span>Rival del amistoso</span>
                <select value={rival} onChange={(e) => setRival(e.target.value)}>
                  <option value="">Al azar</option>
                  {selecciones.map((s) => <option key={s.nombre} value={s.nombre}>{s.nombre} (poder {s.poder})</option>)}
                </select>
              </label>
              <button type="button" className="boton brillante" onClick={jugar} disabled={evaluacion.completos < 11}
                      title={evaluacion.completos < 11 ? 'Completa los 11 titulares para jugar' : undefined}>
                ⚽ Jugar amistoso
              </button>
            </div>
          </div>

          <aside className="banco">
            <h3>Tu colección <small>({coleccion.length})</small></h3>
            {seleccionado !== null && (
              <p className="pista">Elige a quién poner de <b>{lugares[seleccionado][0].toLowerCase()}</b></p>
            )}
            <input type="search" placeholder="Buscar jugador" value={filtro.texto} aria-label="Buscar en tu colección"
                   onChange={(e) => setFiltro((f) => ({ ...f, texto: e.target.value }))} />
            <div className="chips" role="group" aria-label="Posición">
              {['', ...POSICIONES].map((p) => (
                <button key={p || 'todas'} type="button" className={filtro.posicion === p ? 'chip activo' : 'chip'}
                        onClick={() => setFiltro((f) => ({ ...f, posicion: p }))}>{p ? ABREVIATURA[p] : 'Todos'}</button>
              ))}
            </div>
            <ul className="lista-banco">
              {banco.map((j) => (
                <li key={j.clave}>
                  <button type="button" draggable className={`jugador-banco ${usados.has(j.clave) ? 'usado' : ''} borde-izq-${j.rareza}`}
                          onDragStart={(e) => e.dataTransfer.setData('text/plain', String(j.clave))}
                          onClick={() => {
                            if (seleccionado !== null) colocar(seleccionado, j.clave);
                            else {
                              const libre = lugares.findIndex(([pos], i) => editor.puestos[i] === undefined && pos === j.posicion);
                              if (libre >= 0) colocar(libre, j.clave);
                            }
                          }}
                          aria-label={`${j.nombre}, ${j.posicion}, ${j.valoracion}${usados.has(j.clave) ? ', en la cancha' : ''}`}>
                    <span className="mini-avatar"><AvatarJugador jugador={j} /></span>
                    <span className="banco-datos"><b>{j.nombre}</b><small><Bandera pais={j.pais} titulo={j.equipo} /> {ABREVIATURA[j.posicion]}</small></span>
                    <span className={`banco-media texto-${j.rareza}`}>{j.valoracion}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}

      {porEliminar && (
        <Confirmar titulo={`¿Eliminar la plantilla «${porEliminar.nombre}»?`} onConfirmar={eliminar} onCancelar={() => setPorEliminar(null)}>
          Tus jugadores siguen en el álbum; solo se borra esta alineación.
        </Confirmar>
      )}
      {partido && <Partido local={partido.local} visitante={partido.visitante} onCerrar={() => setPartido(null)} />}
    </section>
  );
}
