// Banderas simplificadas en SVG (sin descargar imagenes): se ven igual en cualquier sistema
const FORMAS = {
  QAT: (
    <>
      <rect width="30" height="20" fill="#8a1538" />
      <path d="M0 0h9l3 1.1-3 1.1 3 1.1-3 1.1 3 1.1-3 1.1 3 1.1-3 1.1 3 1.1-3 1.1 3 1.1-3 1.1 3 1.1-3 1.1 3 1.1-3 1.1 3 1.1-3 1.1H0z" fill="#fff" />
    </>
  ),
  MEX: (
    <>
      <rect width="10" height="20" fill="#006847" /><rect x="10" width="10" height="20" fill="#fff" />
      <rect x="20" width="10" height="20" fill="#ce1126" /><circle cx="15" cy="10" r="2.6" fill="#8c5a2b" />
    </>
  ),
  ARG: (
    <>
      <rect width="30" height="20" fill="#75aadb" /><rect y="6.67" width="30" height="6.67" fill="#fff" />
      <circle cx="15" cy="10" r="2" fill="#f6b40e" />
    </>
  ),
  FRA: (
    <>
      <rect width="10" height="20" fill="#002395" /><rect x="10" width="10" height="20" fill="#fff" />
      <rect x="20" width="10" height="20" fill="#ed2939" />
    </>
  ),
  CRO: (
    <>
      <rect width="30" height="20" fill="#171796" /><rect width="30" height="13.33" fill="#fff" />
      <rect width="30" height="6.67" fill="#ff0000" />
      <path d="M12 6h6v6.5a3 3 0 0 1-6 0z" fill="#fff" stroke="#ff0000" strokeWidth=".4" />
      <path d="M12 6h1.5v1.6H12zm3 0h1.5v1.6H15zm-1.5 1.6H15v1.6h-1.5zm3 0H18v1.6h-1.5zM12 9.2h1.5v1.6H12zm3 0h1.5v1.6H15zm-1.5 1.6H15v1.6h-1.5zm3 0H18v1.4l-.3.6h-1.2z" fill="#ff0000" />
    </>
  ),
  ESP: (
    <>
      <rect width="30" height="20" fill="#aa151b" /><rect y="5" width="30" height="10" fill="#f1bf00" />
    </>
  ),
  GER: (
    <>
      <rect width="30" height="6.67" fill="#000" /><rect y="6.67" width="30" height="6.67" fill="#dd0000" />
      <rect y="13.33" width="30" height="6.67" fill="#ffce00" />
    </>
  ),
  ENG: (
    <>
      <rect width="30" height="20" fill="#fff" /><rect x="13" width="4" height="20" fill="#ce1124" />
      <rect y="8" width="30" height="4" fill="#ce1124" />
    </>
  ),
  POR: (
    <>
      <rect width="12" height="20" fill="#006600" /><rect x="12" width="18" height="20" fill="#ff0000" />
      <circle cx="12" cy="10" r="3.4" fill="#ffcc00" /><circle cx="12" cy="10" r="2" fill="#ff0000" />
    </>
  ),
  MAR: (
    <>
      <rect width="30" height="20" fill="#c1272d" />
      <path d="M15 5.2l1.4 4.3h-2.8l1.4-4.3zM15 5.2l-1.4 4.3m-2.3-1.3h7.4l-6 4.3 2.3-7m1.4 0 2.3 7-6-4.3" fill="none" stroke="#006233" strokeWidth=".7" />
    </>
  ),
};

export default function Bandera({ pais, titulo, className = 'bandera' }) {
  return (
    <svg className={className} viewBox="0 0 30 20" role="img" aria-label={titulo ?? `Bandera ${pais}`}>
      {FORMAS[pais] ?? <rect width="30" height="20" fill="#556" />}
    </svg>
  );
}
