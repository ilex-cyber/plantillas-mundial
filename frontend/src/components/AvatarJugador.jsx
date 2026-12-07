import { useId, useState } from 'react';
import { urlFoto } from '../api/plantillaApi.js';
import { uniformeDe, semilla } from '../utils/equipos.js';

// Peinados de la silueta (se elige uno por jugador a partir de su nombre, siempre el mismo)
const PEINADOS = [
  'M31 40c0-14 9-22 19-22s19 8 19 22c-3-6-9-9-19-9s-16 3-19 9z',                          // corto
  'M30 42c-1-16 8-25 20-25s21 9 20 25c-2-4-4-8-6-9-1 4-6 5-14 5s-13-1-14-5c-2 1-4 5-6 9z',  // con volumen
  'M32 37c2-10 9-15 18-15s16 5 18 15c-5-3-11-4-18-4s-13 1-18 4z',                         // rapado
  'M29 44c-2-12 3-22 9-24 3-4 9-5 13-3 4-2 10 0 12 3 6 3 9 12 7 24-2-6-5-10-8-11-4 2-9 3-14 3s-10-1-13-3c-3 1-5 5-6 11z', // rizado
  'M29 48c-3-19 7-30 21-30s24 11 21 30c-1-8-4-13-8-15-3 2-8 3-13 3s-10-1-13-3c-4 2-7 7-8 15z', // largo
];

// Imagen del jugador: su foto si ya se subio; si no, un avatar ilustrado con la camiseta de su
// seleccion y su dorsal. No se descargan fotos de internet: cada imagen sale del propio sistema.
export default function AvatarJugador({ jugador, className = 'avatar' }) {
  const [fallo, setFallo] = useState(false);
  const id = useId().replace(/:/g, '');
  if (jugador.foto && !fallo) {
    return (
      <img className={`${className} avatar-foto`} src={urlFoto(jugador)} alt={`Foto de ${jugador.nombre}`}
           loading="lazy" onError={() => setFallo(true)} />
    );
  }
  const u = uniformeDe(jugador.pais);
  const s = semilla(jugador.nombre);
  const peinado = PEINADOS[s % PEINADOS.length];
  const tono = ['#262b40', '#2d3148', '#22273a', '#30354d'][(s >> 3) % 4];
  const camiseta = u.patron === 'liso' ? u.base : `url(#pat-${id})`;

  return (
    <svg className={className} viewBox="0 0 100 120" role="img" aria-label={`Ilustración de ${jugador.nombre}`}>
      <defs>
        <radialGradient id={`fondo-${id}`} cx="50%" cy="35%" r="75%">
          <stop offset="0" stopColor={u.base} stopOpacity=".95" />
          <stop offset="1" stopColor="#0b0f1e" />
        </radialGradient>
        <linearGradient id={`piel-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4a5170" />
          <stop offset="1" stopColor={tono} />
        </linearGradient>
        {u.patron === 'rayas' && (
          <pattern id={`pat-${id}`} width="16" height="10" patternUnits="userSpaceOnUse">
            <rect width="16" height="10" fill={u.base} /><rect x="5" width="6" height="10" fill={u.detalle} />
          </pattern>
        )}
        {u.patron === 'cuadros' && (
          <pattern id={`pat-${id}`} width="12" height="12" patternUnits="userSpaceOnUse">
            <rect width="12" height="12" fill={u.detalle} /><rect width="6" height="6" fill={u.base} />
            <rect x="6" y="6" width="6" height="6" fill={u.base} />
          </pattern>
        )}
      </defs>
      <rect width="100" height="120" fill={`url(#fondo-${id})`} />
      <circle cx="50" cy="44" r="38" fill="#fff" opacity=".06" />
      {/* hombros con la camiseta */}
      <path d="M6 120c0-24 14-38 30-41l14 9 14-9c16 3 30 17 30 41z" fill={camiseta} />
      {u.acento && <path d="M14 98l12-12M86 98L74 86" stroke={u.acento} strokeWidth="3" strokeLinecap="round" />}
      {/* cuello y cabeza */}
      <path d="M41 66h18v14l-9 8-9-8z" fill={`url(#piel-${id})`} />
      <path d="M36 79l14 11 14-11" fill="none" stroke={u.detalle} strokeWidth="3.2" strokeLinejoin="round" />
      <ellipse cx="50" cy="46" rx="17" ry="21" fill={`url(#piel-${id})`} />
      <path d={peinado} fill="#151827" />
      <ellipse cx="44" cy="40" rx="5" ry="8" fill="#fff" opacity=".07" />
      {/* dorsal en el pecho */}
      <text x="50" y="113" textAnchor="middle" fontSize="20" fontWeight="900" fill={u.numero}
            fontFamily="'Segoe UI', system-ui, sans-serif" stroke={u.base} strokeWidth=".6">
        {jugador.dorsal}
      </text>
    </svg>
  );
}
