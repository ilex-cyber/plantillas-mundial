const POSICIONES = ['Portero', 'Defensa', 'Mediocampista', 'Delantero'];

export default function Filtros({ equipos, filtros, onCambio }) {
  return (
    <section className="filtros" aria-label="Filtros de la plantilla">
      <label className="campo">
        <span>Selección</span>
        <select
          value={filtros.equipo}
          onChange={(e) => onCambio({ ...filtros, equipo: e.target.value })}
        >
          <option value="">Todas las selecciones</option>
          {equipos.map((eq) => (
            <option key={eq.clave} value={eq.clave}>
              {eq.nombre} · Grupo {eq.grupo} ({eq.jugadores})
            </option>
          ))}
        </select>
      </label>

      <div className="campo">
        <span>Posición</span>
        <div className="chips" role="group">
          {['', ...POSICIONES].map((p) => (
            <button
              key={p || 'todas'}
              type="button"
              className={filtros.posicion === p ? 'chip activo' : 'chip'}
              onClick={() => onCambio({ ...filtros, posicion: p })}
            >
              {p || 'Todas'}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
