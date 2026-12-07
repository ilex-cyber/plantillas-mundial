import { useEffect, useState } from 'react';

// Tiempo restante hasta una fecha, actualizado cada segundo ("05:12:09")
export function useCuentaAtras(fecha) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!fecha) return '';
  const resta = Math.max(0, new Date(fecha).getTime() - ahora);
  const h = Math.floor(resta / 3_600_000);
  const m = Math.floor((resta % 3_600_000) / 60_000);
  const s = Math.floor((resta % 60_000) / 1000);
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}
