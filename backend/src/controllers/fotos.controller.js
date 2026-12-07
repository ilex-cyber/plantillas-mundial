import { db, conUsuario } from '../db/pool.js';
import { eq, sql } from 'drizzle-orm';
import { jugadores, jugadorFoto } from '../db/esquema.js';
import { claveDeRuta } from './plantilla.controller.js';

export const MAX_BYTES_FOTO = 400_000;

// Firma de los primeros bytes de cada formato: el tipo declarado tiene que coincidir con el contenido
const FIRMAS = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

// Convierte "data:image/jpeg;base64,..." en { tipo, datos } o devuelve un mensaje de error
export function leerImagen(entrada) {
  const m = typeof entrada === 'string' && /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(entrada);
  if (!m) return { error: 'La imagen debe ser JPG, PNG o WebP' };
  const datos = Buffer.from(m[2], 'base64');
  if (datos.length === 0) return { error: 'La imagen está vacía' };
  if (datos.length > MAX_BYTES_FOTO) return { error: 'La imagen supera los 400 KB' };
  if (!FIRMAS[m[1]](datos)) return { error: 'El contenido no corresponde a una imagen válida' };
  return { tipo: m[1], datos };
}

// GET /api/jugadores/:clave/foto -> la imagen tal cual (la URL lleva ?v=<version> para la cache)
export async function obtenerFoto(req, res, next) {
  const clave = claveDeRuta(req, res);
  if (clave === null) return;
  try {
    const rows = await db.select({ tipo: jugadorFoto.tipo, datos: jugadorFoto.datos })
      .from(jugadorFoto).where(eq(jugadorFoto.jugador, clave));
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Este jugador no tiene foto' });
    }
    res.set({ 'Content-Type': rows[0].tipo, 'Cache-Control': 'private, max-age=86400' });
    res.send(rows[0].datos);
  } catch (err) {
    next(err);
  }
}

// PUT /api/jugadores/:clave/foto  { imagen: "data:image/...;base64,..." }
export async function guardarFoto(req, res, next) {
  const clave = claveDeRuta(req, res);
  if (clave === null) return;
  const imagen = leerImagen(req.body?.imagen);
  if (imagen.error) {
    return res.status(400).json({ ok: false, error: imagen.error, errores: { imagen: imagen.error } });
  }
  try {
    // INSERT ... ON CONFLICT DO UPDATE (upsert) con Drizzle: una sola foto por jugador
    const rows = await conUsuario(req.usuario.usuario, async (tx) => {
      const existe = await tx.select({ clave: jugadores.clave }).from(jugadores).where(eq(jugadores.clave, clave));
      if (existe.length === 0) return [];
      return tx.insert(jugadorFoto)
        .values({ jugador: clave, tipo: imagen.tipo, datos: imagen.datos })
        .onConflictDoUpdate({
          target: jugadorFoto.jugador,
          set: { tipo: imagen.tipo, datos: imagen.datos, actualizada: sql`now()` },
        })
        .returning({ foto: sql`(extract(epoch FROM ${jugadorFoto.actualizada}) * 1000)::bigint` });
    });
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: `No existe un jugador con la clave ${clave}` });
    }
    res.json({ ok: true, mensaje: 'Foto actualizada', data: { clave, foto: rows[0].foto } });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/jugadores/:clave/foto -> vuelve al avatar ilustrado
export async function eliminarFoto(req, res, next) {
  const clave = claveDeRuta(req, res);
  if (clave === null) return;
  try {
    const borradas = await db.delete(jugadorFoto).where(eq(jugadorFoto.jugador, clave))
      .returning({ jugador: jugadorFoto.jugador });
    if (borradas.length === 0) {
      return res.status(404).json({ ok: false, error: 'Este jugador no tiene foto' });
    }
    res.json({ ok: true, mensaje: 'Foto eliminada', data: { clave, foto: null } });
  } catch (err) {
    next(err);
  }
}
