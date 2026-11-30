import app from './app.js';
import { pool } from './db/pool.js';

const PORT = Number(process.env.PORT) || 4000;

// Antes de escuchar peticiones se comprueba que PostgreSQL responde
try {
  const { rows } = await pool.query('SELECT current_user AS usuario, current_database() AS base');
  console.log(`[db] Conectado a PostgreSQL: base "${rows[0].base}" con el usuario "${rows[0].usuario}"`);
} catch (err) {
  console.error('[db] No se pudo conectar a PostgreSQL:', err.message);
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`[api] Plantillas Mundial escuchando en http://localhost:${PORT}/api`);
});
