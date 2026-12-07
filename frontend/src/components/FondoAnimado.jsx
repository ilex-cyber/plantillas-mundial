// Fondo vivo de toda la aplicacion: manchas de luz que se desplazan, reflectores de estadio
// que barren la escena y balones flotando. Solo CSS; se detiene con prefers-reduced-motion.
const BALONES = Array.from({ length: 9 }, (_, i) => i);

export default function FondoAnimado() {
  return (
    <div className="fondo-animado" aria-hidden="true">
      <span className="mancha mancha-1" />
      <span className="mancha mancha-2" />
      <span className="mancha mancha-3" />
      <span className="reflector reflector-izq" />
      <span className="reflector reflector-der" />
      <span className="lineas-cancha" />
      {BALONES.map((i) => <span key={i} className="balon-flotante" style={{ '--i': i }}>{i % 3 === 0 ? '⚽' : '✦'}</span>)}
    </div>
  );
}
