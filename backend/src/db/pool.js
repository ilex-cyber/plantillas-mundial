import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import * as esquema from './esquema.js';

const { Pool } = pg;

// Un solo pool de conexiones para toda la API.
// - En la nube (Render + Neon) se usa DATABASE_URL, que incluye sslmode=require.
// - En el equipo local se usan las variables PG* del archivo .env.
const conexion = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.PGHOST,
      port: Number(process.env.PGPORT),
      database: process.env.PGDATABASE,
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
    };

export const pool = new Pool({ ...conexion, max: 5, idleTimeoutMillis: 30_000 });

pool.on('error', (err) => {
  console.error('[db] Error inesperado en una conexion inactiva:', err.message);
});

// Ejecuta fn(cliente) dentro de una transaccion que identifica al usuario de la aplicacion.
// El disparador de la bitacora lee ese dato con current_setting('app.usuario'), asi cada
// alta, edicion o baja queda registrada con la persona que la hizo y no solo con plantillas_app.
export async function comoUsuario(usuario, fn) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query("SELECT set_config('app.usuario', $1, true)", [usuario]);
    const resultado = await fn(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    cliente.release();
  }
}

// ---------- Drizzle ORM ----------
// db usa el mismo pool de pg: las consultas del CRUD se escriben con el constructor de consultas
// de Drizzle (db.select, db.insert, db.update, db.delete) sobre las tablas de esquema.js.
export const db = drizzle({ client: pool, schema: esquema });

// Igual que comoUsuario, pero con una transaccion de Drizzle: fn recibe tx (mismo API que db).
// set_config(..., true) vale solo dentro de la transaccion, asi la bitacora registra al usuario real.
export function conUsuario(usuario, fn) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.usuario', ${usuario}, true)`);
    return fn(tx);
  });
}
