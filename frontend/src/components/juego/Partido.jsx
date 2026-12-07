import { useEffect, useMemo, useRef, useState } from 'react';
import Modal from '../Modal.jsx';
import Bandera from '../Bandera.jsx';
import { simularPartido } from '../../utils/plantilla.js';
import { lanzarConfeti } from '../../utils/confeti.js';

const DURACION_MS = 7000;   // los 90 minutos pasan en 7 segundos

// Partido amistoso animado: el reloj avanza, los goles aparecen en su minuto y al final el resultado
export default function Partido({ local, visitante, onCerrar }) {
  const resultado = useMemo(() => simularPartido(local, visitante), [local, visitante]);
  const [minuto, setMinuto] = useState(0);
  const [gol, setGol] = useState(null);
  const saltar = useRef(false);
  const terminado = minuto >= 90;

  useEffect(() => {
    const inicio = performance.now();
    let marco;
    const paso = (t) => {
      const m = saltar.current ? 90 : Math.min(90, Math.floor(((t - inicio) / DURACION_MS) * 90));
      setMinuto(m);
      if (m < 90) marco = requestAnimationFrame(paso);
    };
    marco = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(marco);
  }, []);

  const golesHastaAhora = resultado.goles.filter((g) => g.minuto <= minuto);
  const ultimo = golesHastaAhora.at(-1);
  useEffect(() => {
    if (!ultimo) return undefined;
    setGol(ultimo);
    const t = setTimeout(() => setGol(null), 1100);
    return () => clearTimeout(t);
  }, [ultimo]);

  useEffect(() => {
    if (terminado && resultado.resultado === 'victoria') lanzarConfeti({ cantidad: 220 });
  }, [terminado, resultado.resultado]);

  const marcador = (lado) => golesHastaAhora.filter((g) => g.lado === lado).length;
  const titulo = { victoria: '¡Victoria!', derrota: 'Derrota', empate: 'Empate' }[resultado.resultado];

  return (
    <Modal etiqueta="Partido amistoso" onCerrar={onCerrar} ancho="ancho">
      <div className={`partido ${terminado ? `final-${resultado.resultado}` : ''}`}>
        <div className="marcador">
          <div className="marcador-equipo">
            <span className="escudo-local">★</span>
            <strong>{local.nombre}</strong>
            <small>Poder {local.poder}</small>
          </div>
          <div className="marcador-centro">
            <span className="goles" aria-live="polite">{marcador('local')} – {marcador('visitante')}</span>
            <span className={`reloj ${terminado ? 'fin' : ''}`}>{terminado ? 'FINAL' : `${minuto}'`}</span>
          </div>
          <div className="marcador-equipo">
            <Bandera pais={visitante.pais} titulo={visitante.nombre} className="bandera-grande" />
            <strong>{visitante.nombre}</strong>
            <small>Poder {visitante.poder}</small>
          </div>
        </div>
        <div className="cancha-mini" aria-hidden="true">
          <span className="balon-rodando" style={{ left: `${5 + (minuto / 90) * 90}%` }}>⚽</span>
        </div>
        {gol && <div className="anuncio-gol" key={`${gol.minuto}-${gol.lado}`}>¡GOOOL!</div>}
        <ol className="cronica">
          {golesHastaAhora.length === 0 && <li className="cronica-vacia">Rueda el balón…</li>}
          {golesHastaAhora.map((g) => (
            <li key={`${g.minuto}-${g.lado}-${g.autor}`} className={`cronica-${g.lado}`}>
              <b>{g.minuto}'</b> ⚽ {g.autor} <small>({g.lado === 'local' ? local.nombre : visitante.nombre})</small>
            </li>
          ))}
        </ol>
        {terminado && (
          <div className="resultado-final">
            <h2>{titulo}</h2>
            <div className="acciones">
              <button type="button" className="boton" onClick={onCerrar} data-autofocus>Cerrar</button>
            </div>
          </div>
        )}
        {!terminado && (
          <div className="acciones">
            <button type="button" className="boton secundario" onClick={() => { saltar.current = true; }}>Ir al final</button>
          </div>
        )}
      </div>
    </Modal>
  );
}
