# Plantillas · Mundial Qatar 2022

Aplicación web para consultar y administrar las plantillas de las selecciones del Mundial Qatar 2022,
con inicio de sesión, roles y permisos.

**Aplicación publicada:** https://plantillas-mundial.onrender.com  ·  **Código:** https://github.com/ilex-cyber/plantillas-mundial

| Historia | Descripción | Versión |
|---|---|---|
| HU01 | Consultar plantilla de jugadores (filtro por selección y posición) | 1.0.0 |
| HU02 | Registrar un jugador (alta con validación) | 1.1.0 |
| HU03 | Editar un jugador | 1.2.0 |
| HU04 | Dar de baja un jugador (con confirmación) | 1.3.0 |
| — | Pruebas automatizadas de interfaz y colección CRUD de Postman | 1.4.0 |
| HU05 | Iniciar sesión con roles y permisos; despliegue en la nube | 2.0.0 |

Stack: **PostgreSQL** · **Node.js 24 + Express 4** · **React 18 + Vite 6** · **Docker**.
Producción: **Render** (servicio web con la imagen Docker) + **Neon** (PostgreSQL administrado).
Cambios por versión en [CHANGELOG.md](CHANGELOG.md).

```
navegador ──HTTPS──► Render: contenedor Docker (Express sirve /api y el React compilado)
                              │  usuario plantillas_app (mínimo privilegio), TLS
                              ▼
                     Neon: PostgreSQL (base mundial)
```

## Roles y permisos

| Permiso | administrador | capturista | consultor |
|---|:-:|:-:|:-:|
| `jugadores:ver` — consultar selecciones y jugadores | ✓ | ✓ | ✓ |
| `jugadores:crear` — registrar jugadores | ✓ | ✓ | — |
| `jugadores:editar` — editar jugadores | ✓ | ✓ | — |
| `jugadores:eliminar` — dar de baja jugadores | ✓ | — | — |
| `usuarios:ver` — consultar usuarios, roles y permisos | ✓ | — | — |

Cuentas: `angel` (administrador), `roberto` (capturista) e `invitado` (consultor). Las contraseñas no están
en el repositorio: se definen en variables de entorno y en la base solo se guarda su hash bcrypt.

Cómo funciona:

1. `POST /api/auth/login` compara la contraseña con el hash bcrypt (costo 12). Tras 5 fallos seguidos la cuenta
   se bloquea 15 minutos, y cada IP tiene un límite de 20 intentos cada 15 minutos.
2. Si es correcta, la API firma un **JWT** (HS256, 8 h) que solo contiene la clave del usuario y lo envía en
   una cookie `httpOnly`, `SameSite=Strict` y `Secure`. JavaScript no puede leerla.
3. En cada petición, el middleware `autenticar` valida la cookie y lee el rol y los permisos actuales en
   PostgreSQL (vista `v_permisos_usuario`). Después, `requierePermiso('...')` responde **403** si el rol no
   tiene el permiso que exige la ruta. Sin sesión, la respuesta es **401**.
4. React consulta `GET /api/auth/sesion` y oculta los botones que el rol no puede usar. Es solo una ayuda
   visual: la seguridad la aplica la API.
5. Cada alta, edición o baja guarda en la bitácora el usuario de la aplicación que la hizo (`usuario_app`).

## Opción A · Docker Compose (recomendada para reproducir)

Requisitos: Docker Desktop y Node.js 22 o superior (solo para generar el `.env`).

```bash
git clone https://github.com/ilex-cyber/plantillas-mundial.git
cd plantillas-mundial
node deploy/generar_env.js > .env      # secretos aleatorios: contraseñas de PostgreSQL, JWT y cuentas
docker compose up -d --build
```

Abra http://localhost:8080 y entre con `angel`, `roberto` o `invitado`. Las contraseñas están en el `.env`
que acaba de generar. Compose crea la base `mundial` con `db/despliegue/01_mundial.sql`, el usuario
`plantillas_app`, las tres cuentas y, por último, inicia la aplicación.

Para detener el entorno use `docker compose down`. Para borrar también los datos, use `docker compose down -v`.

## Opción B · Publicar en Render + Neon

1. **Neon**: cree un proyecto (región AWS US East 2, Ohio; la versión 18 es la predeterminada) y copie la cadena de conexión
   del propietario.
2. Cree `deploy/.produccion.env` (no se sube a Git) con `NEON_URL_PROPIETARIO=<cadena>` y ejecute:
   ```bash
   npm ci --prefix backend
   node deploy/preparar_neon.js
   ```
   El script carga las tablas y los datos, crea `plantillas_app` con permisos mínimos, crea las cuentas y
   escribe en el mismo archivo la `DATABASE_URL` de la aplicación.
3. **Render**: *New → Blueprint* con la URL pública del repositorio. `render.yaml` crea el servicio web
   desde el `Dockerfile`, con `JWT_SECRET` generado por Render. Pegue la `DATABASE_URL` del paso 2 cuando
   Render la pida.
4. Para publicar una versión nueva, haga `git push` a `main` y use *Manual Deploy → Deploy latest commit*.
   Si conecta su cuenta de GitHub a Render, el despliegue es automático en cada push. Render comprueba
   `/api/salud` antes de dirigir tráfico a la nueva versión.

> El plan gratuito de Render suspende el servicio tras 15 minutos sin uso. La primera visita después de
> eso tarda unos 50 segundos.

## Opción C · Desarrollo local sin Docker para la app

1. PostgreSQL con la base `mundial`: cargue `db/despliegue/01_mundial.sql`,
   `db/migraciones/004_album_sobres_admin.sql` y `02_usuario_app.sql`, en ese orden
   (o, sobre la base de las actividades, `db/seed_plantillas.sql` y las migraciones 002, 003 y 004).
   Una base que ya tenía la versión 2.0 solo necesita la migración 004, ejecutada como propietario.
2. API (puerto 4000):
   ```bash
   cd backend
   cp .env.example .env   # complete las variables
   npm install
   npm run usuarios       # crea las cuentas (requiere DATABASE_URL_ADMIN)
   npm run dev
   ```
3. Frontend (puerto 5173, con proxy de `/api` hacia el puerto 4000):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Endpoints

| Método | Ruta | Permiso | Respuestas |
|---|---|---|---|
| GET | `/api/salud` | público | 200 |
| POST | `/api/auth/login` | público | 200 + cookie; 400 faltan datos; 401 credenciales; 423 cuenta bloqueada; 429 demasiados intentos |
| POST | `/api/auth/logout` | público | 200 (borra la cookie) |
| GET | `/api/auth/sesion` | sesión | 200 usuario, rol y permisos; 401 |
| GET | `/api/equipos` | `jugadores:ver` | 200; 401; 403 |
| GET | `/api/jugadores?equipo=&posicion=` | `jugadores:ver` | 200; 400; 404 |
| GET | `/api/jugadores/:clave` | `jugadores:ver` | 200; 400; 404 |
| POST | `/api/jugadores` | `jugadores:crear` | 201 + `Location`; 400; 403; 409 dorsal repetido |
| PUT | `/api/jugadores/:clave` | `jugadores:editar` | 200; 400; 403; 404; 409 |
| DELETE | `/api/jugadores/:clave` | `jugadores:eliminar` | 200; 400; 403; 404 |
| GET | `/api/usuarios` | `usuarios:ver` | 200 cuentas con rol y último acceso (sin hashes) |
| GET | `/api/roles` | `usuarios:ver` | 200 matriz de roles y permisos |

## Pruebas automatizadas

```bash
cd backend && npm test     # node --test + Supertest: login, permisos por rol, CRUD y validación (50)
cd frontend && npm test    # Vitest + Testing Library: login, acciones por rol, formulario y baja (22)
```

Colecciones de Postman en `docs/postman/` (ejecutables con Newman).

## Estructura

```
backend/   API Express: src/auth (sesión y permisos), src/controllers, src/routes, scripts, test
frontend/  React + Vite: Raiz.jsx (sesión), App.jsx, components, api, hooks
db/        semilla, migraciones 002 y 003, y despliegue (01_mundial.sql, 02_usuario_app.sql)
deploy/    generar_env.js, preparar_neon.js, initdb para Compose
Dockerfile · docker-compose.yml · render.yaml
```
