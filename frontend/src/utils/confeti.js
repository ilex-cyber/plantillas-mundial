// Lluvia de confeti sobre un <canvas> temporal (sin librerias). Se limpia sola al terminar.
const COLORES = ['#f5c542', '#ff4d8d', '#22d3ee', '#34d399', '#a78bfa', '#ffffff'];

export function lanzarConfeti({ x = 0.5, y = 0.45, cantidad = 160, colores = COLORES } = {}) {
  if (typeof document === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confeti';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }

  const piezas = Array.from({ length: cantidad }, () => {
    const angulo = Math.random() * Math.PI * 2;
    const fuerza = 6 + Math.random() * 10;
    return {
      x: canvas.width * x, y: canvas.height * y,
      vx: Math.cos(angulo) * fuerza, vy: Math.sin(angulo) * fuerza - 6,
      giro: Math.random() * Math.PI, vg: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 7, h: 3 + Math.random() * 5,
      color: colores[Math.floor(Math.random() * colores.length)],
      vida: 1,
    };
  });

  let marco;
  const dibujar = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let vivas = 0;
    for (const p of piezas) {
      p.vy += 0.32; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.giro += p.vg; p.vida -= 0.007;
      if (p.vida <= 0 || p.y > canvas.height + 20) continue;
      vivas++;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.vida);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.giro);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.giro * 2)));
      ctx.restore();
    }
    if (vivas > 0) marco = requestAnimationFrame(dibujar);
    else canvas.remove();
  };
  marco = requestAnimationFrame(dibujar);
  setTimeout(() => { cancelAnimationFrame(marco); canvas.remove(); }, 6000);
}
