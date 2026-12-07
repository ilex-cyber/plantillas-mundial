// Prepara la base de datos de produccion en Neon. Uso (desde la raiz del repositorio):
//   node deploy/preparar_neon.js
// Lee deploy/.produccion.env, que NO se sube a Git, con al menos:
//   NEON_URL_PROPIETARIO=postgresql://neondb_owner:...@...neon.tech/neondb?sslmode=require
// Pasos: carga estructura y datos, crea el usuario plantillas_app con permisos minimos,
// crea las cuentas de la aplicacion y deja en el mismo archivo la DATABASE_URL para Render.
// Usa psql dentro de Docker (imagen postgres:17), asi no hace falta instalar PostgreSQL.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARCHIVO = join(RAIZ, 'deploy', '.produccion.env');
const pg = createRequire(join(RAIZ, 'backend', 'package.json'))('pg');
const azar = (n) => randomBytes(n).toString('base64url');

// ---- 1. Variables ----
if (!existsSync(ARCHIVO)) {
  console.error('Falta deploy/.produccion.env con NEON_URL_PROPIETARIO=...');
  process.exit(1);
}
const env = Object.fromEntries(readFileSync(ARCHIVO, 'utf8').split(/\r?\n/)
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
if (!env.NEON_URL_PROPIETARIO) throw new Error('Falta NEON_URL_PROPIETARIO');
env.CLAVE_APP ??= azar(24);
env.USUARIO_ADMIN_CONTRASENA ??= `Adm-${azar(9)}`;
env.USUARIO_CAPTURISTA_CONTRASENA ??= `Cap-${azar(9)}`;
env.USUARIO_CONSULTOR_CONTRASENA ??= `Con-${azar(9)}`;
const urlApp = new URL(env.NEON_URL_PROPIETARIO);
urlApp.username = 'plantillas_app';
urlApp.password = env.CLAVE_APP;
urlApp.searchParams.set('sslmode', 'verify-full');   // TLS con verificacion del certificado del servidor
env.DATABASE_URL = urlApp.toString();
// La carga y la administracion usan la conexion directa; la app usa el pooler (si la URL lo trae)
const urlDirecta = env.NEON_URL_PROPIETARIO.replace('-pooler.', '.');
const guardar = () => writeFileSync(ARCHIVO,
  '# Secretos de produccion (NO subir a Git). Generado por deploy/preparar_neon.js\n' +
  Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
guardar();

// ---- 2. psql en Docker: el script SQL entra por la entrada estandar ----
function psql(archivo, variables = {}) {
  const args = ['run', '-i', '--rm', 'postgres:17', 'psql', urlDirecta, '-q', '-v', 'ON_ERROR_STOP=1',
    ...Object.entries(variables).flatMap(([k, v]) => ['-v', `${k}=${v}`]), '-f', '-'];
  const r = spawnSync('docker', args, { input: readFileSync(join(RAIZ, archivo)), stdio: ['pipe', 'inherit', 'inherit'] });
  if (r.status !== 0) throw new Error(`psql fallo con ${archivo}`);
  console.log(`✓ ${archivo}`);
}

const cliente = new pg.Client({ connectionString: urlDirecta });
await cliente.connect();
const { rows } = await cliente.query(`SELECT to_regclass('public.jugadores') IS NOT NULL AS existe, version()`);
console.log(`Conectado a Neon: ${rows[0].version.split(' on ')[0]}`);
if (rows[0].existe) {
  console.log('• La base ya tiene la tabla jugadores: no se vuelve a cargar 01_mundial.sql');
} else {
  psql('db/despliegue/01_mundial.sql');
}
const { rows: m4 } = await cliente.query(`SELECT to_regclass('public.coleccion') IS NOT NULL AS existe`);
if (m4[0].existe) {
  console.log('• La migracion 004 (album, sobres y administracion) ya estaba aplicada');
} else {
  psql('db/migraciones/004_album_sobres_admin.sql');
}
psql('db/despliegue/02_usuario_app.sql', { clave_app: env.CLAVE_APP });

// ---- 3. Cuentas de la aplicacion (hash bcrypt) ----
const r = spawnSync(process.execPath, ['scripts/crear_usuarios.js'], {
  cwd: join(RAIZ, 'backend'), stdio: 'inherit',
  env: { ...process.env, ...env, DATABASE_URL_ADMIN: urlDirecta },
});
if (r.status !== 0) throw new Error('No se pudieron crear las cuentas');

// ---- 4. Comprobacion con el usuario de la aplicacion ----
const app = new pg.Client({ connectionString: env.DATABASE_URL });
await app.connect();
const prueba = await app.query(
  `SELECT current_user, (SELECT count(*) FROM jugadores)::int AS jugadores, (SELECT count(*) FROM usuarios)::int AS cuentas`);
console.log('Usuario de la app:', prueba.rows[0]);
await app.end();
await cliente.end();
console.log('\nListo. Copia DATABASE_URL de deploy/.produccion.env en la variable DATABASE_URL de Render.');
