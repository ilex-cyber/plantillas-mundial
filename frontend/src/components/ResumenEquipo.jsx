export default function ResumenEquipo({ equipo, total }) {
  if (!equipo) {
    return (
      <div className="resumen">
        <strong>Todas las selecciones</strong>
        <span>{total} jugadores registrados</span>
      </div>
    );
  }
  return (
    <div className="resumen">
      <strong>{equipo.nombre}</strong>
      <span>Grupo {equipo.grupo}</span>
      <span>Entrenador: {equipo.entrenador}</span>
      <span>{total} jugador{total === 1 ? '' : 'es'} en la consulta</span>
    </div>
  );
}
