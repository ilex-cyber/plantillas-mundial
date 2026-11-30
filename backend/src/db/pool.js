import pg from 'pg';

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
