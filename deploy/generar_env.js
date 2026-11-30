// Genera un .env con secretos aleatorios para docker compose:  node deploy/generar_env.js > .env
import { randomBytes } from 'node:crypto';

const azar = (n) => randomBytes(n).toString('base64url');
console.log(`POSTGRES_PASSWORD=${azar(24)}
CLAVE_APP=${azar(24)}
JWT_SECRET=${azar(48)}
USUARIO_ADMIN_CONTRASENA=Adm-${azar(9)}
USUARIO_CAPTURISTA_CONTRASENA=Cap-${azar(9)}
USUARIO_CONSULTOR_CONTRASENA=Con-${azar(9)}`);
