import pg from 'pg';

const { Pool } = pg;

// Un solo pool de conexiones para toda la API. Los datos salen del archivo .env
// (Node los carga con --env-file). El usuario configurado es de solo lectura.
export const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  max: 5,
  idleTimeoutMillis: 30_000,
});

pool.on('error', (err) => {
  console.error('[db] Error inesperado en una conexion inactiva:', err.message);
});
