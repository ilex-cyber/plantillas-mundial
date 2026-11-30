// Crea (o actualiza) las cuentas de la aplicacion. Uso: npm run usuarios
// Las contrasenas se leen de variables de entorno y en la base solo se guarda su hash bcrypt.
// Requiere un usuario de PostgreSQL con permiso de INSERT en usuarios (DATABASE_URL_ADMIN):
// la API, a proposito, no lo tiene.
import bcrypt from 'bcryptjs';
import pg from 'pg';

const CUENTAS = [
  { usuario: 'angel',    nombre: 'Ángel Cruz',    rol: 'administrador', variable: 'USUARIO_ADMIN_CONTRASENA' },
  { usuario: 'roberto',  nombre: 'Roberto Durán', rol: 'capturista',    variable: 'USUARIO_CAPTURISTA_CONTRASENA' },
  { usuario: 'invitado', nombre: 'Invitado',      rol: 'consultor',     variable: 'USUARIO_CONSULTOR_CONTRASENA' },
];
const COSTO_BCRYPT = 12; // 2^12 rondas: ~0.25 s por intento, caro para un ataque de fuerza bruta

const url = process.env.DATABASE_URL_ADMIN;
if (!url) {
  console.error('Define DATABASE_URL_ADMIN con un usuario propietario de la base');
  process.exit(1);
}
const cliente = new pg.Client({ connectionString: url });
await cliente.connect();
try {
  for (const c of CUENTAS) {
    const contrasena = process.env[c.variable];
    if (!contrasena || contrasena.length < 10) {
      throw new Error(`${c.variable} debe tener al menos 10 caracteres`);
    }
    const hash = await bcrypt.hash(contrasena, COSTO_BCRYPT);
    await cliente.query(
      `INSERT INTO usuarios (usuario, nombre, hash_contrasena, rol)
       VALUES ($1, $2, $3, (SELECT clave FROM roles WHERE nombre = $4))
       ON CONFLICT (usuario) DO UPDATE
         SET nombre = EXCLUDED.nombre, hash_contrasena = EXCLUDED.hash_contrasena, rol = EXCLUDED.rol,
             activo = TRUE, intentos_fallidos = 0, bloqueado_hasta = NULL`,
      [c.usuario, c.nombre, hash, c.rol]
    );
    console.log(`Cuenta lista: ${c.usuario} (${c.rol})`);
  }
} finally {
  await cliente.end();
}
