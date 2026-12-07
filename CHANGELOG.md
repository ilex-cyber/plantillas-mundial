# Registro de cambios

Formato basado en *Keep a Changelog*; versiones con *Versionado Semántico*.

## [2.1.0] · Álbum, sobres, plantillas propias, administración y Drizzle ORM

### Agregado
- Migración `004_album_sobres_admin.sql`: valoración y rareza de cada jugador, 66 jugadores reales más
  (99 en total), fotos (`jugador_foto`), colección, sobres, plantillas del usuario y permisos
  `usuarios:crear`, `usuarios:editar`, `usuarios:eliminar`, `roles:gestionar` y `juego:jugar`.
- Fotos de jugador (`GET/PUT/DELETE /api/jugadores/:clave/foto`) y avatar ilustrado cuando no hay foto.
- Juego (`/api/juego`): 3 sobres diarios y 2 de bienvenida, 5 estampas por sobre, canje de repetidas,
  álbum, ranking, plantillas propias (5 formaciones) y partidos amistosos en la interfaz.
- CRUD de usuarios, roles y permisos con protecciones (al menos un administrador activo, registros de sistema).
- Interfaz rediseñada con animaciones: Inicio, Selecciones, Mi álbum, Sobres, Mis plantillas y Usuarios y permisos.
- Pruebas: API 92/92, interfaz 37/37.

### Cambiado
- Acceso a datos con **Drizzle ORM** sobre node-postgres: esquema en `backend/src/db/esquema.js`,
  instancia `db` y transacción `conUsuario()` en `db/pool.js`; CRUD de jugadores, catálogo y fotos con
  el constructor de consultas de Drizzle.

## [2.0.1] · Publicación en Render + Neon

### Cambiado
- `preparar_neon.js` carga los datos por la conexión directa de Neon y la app se conecta por el pooler
  con `sslmode=verify-full` (TLS con verificación del certificado).
- README con la URL pública y los pasos de publicación; pie de página sin versión fija de PostgreSQL.

## [2.0.0] · Inicio de sesión con roles y permisos, y despliegue (Entrega 3)

### Agregado
- Migración `003_autenticacion.sql`: tablas `roles`, `permisos`, `rol_permiso` y `usuarios` (hash bcrypt),
  vista `v_permisos_usuario` y columna `usuario_app` en la bitácora.
- `POST /api/auth/login`, `GET /api/auth/sesion` y `POST /api/auth/logout`: JWT HS256 en cookie `httpOnly`,
  `SameSite=Strict` y `Secure`; bloqueo de la cuenta tras 5 intentos fallidos y límite de intentos por IP.
- Autorización por permisos en cada ruta (401 sin sesión, 403 sin permiso); roles administrador, capturista
  y consultor. `GET /api/usuarios` y `GET /api/roles` para el administrador.
- Pantalla de inicio de sesión; acciones visibles según el rol; pestaña *Usuarios y permisos*.
- Despliegue reproducible: `Dockerfile` multietapa, `docker-compose.yml`, `render.yaml` (Render) y
  `deploy/preparar_neon.js` (Neon). Express sirve el React compilado en la misma URL.
- Pruebas de autenticación y autorización: API 50/50, interfaz 22/22.

### Cambiado
- **Incompatible:** todas las rutas de jugadores requieren sesión y permiso.
- La API acepta `DATABASE_URL` (con TLS) además de las variables `PG*`.
- Los scripts usan `--env-file-if-exists`, para arrancar en la nube sin archivo `.env`.

## [1.4.0] · Pruebas automatizadas de interfaz y colección CRUD (Entrega 2)

### Agregado
- Pruebas de la interfaz con Vitest, Testing Library y jsdom (`npm test` en frontend): formulario de alta y edición,
  confirmación de baja y reglas de validación del cliente.
- Colección de Postman `docs/postman/E2_crud_jugadores.postman_collection.json` con el flujo CRUD encadenado
  (alta → consulta → edición → persistencia → baja → baja repetida) y sus casos 400, 404 y 409.

### Cambiado
- README con los nuevos endpoints, sus respuestas y cómo ejecutar las pruebas.

## [1.3.0] · Baja de jugadores (HU04)

### Agregado
- `DELETE /api/jugadores/:clave`: 200 con los datos del jugador eliminado, 404 si no existe (también al repetir
  la petición) y 400 si la clave no es numérica.
- Botón **Baja** en cada tarjeta con ventana de confirmación; el foco inicia en *Cancelar* y cancelar no envía
  ninguna petición.
- Pruebas automatizadas de la baja.

## [1.2.0] · Edición de jugadores (HU03)

### Agregado
- `GET /api/jugadores/:clave` para consultar un jugador y `PUT /api/jugadores/:clave` para editarlo
  (400 si la clave no es numérica o los datos son inválidos, 404 si no existe, 409 si el dorsal está ocupado).
- Botón **Editar** en cada tarjeta que abre el formulario precargado; la tecla Escape cierra el formulario.
- Pruebas automatizadas de la edición, incluida la persistencia del cambio en PostgreSQL.

### Cambiado
- Tarjetas un poco más anchas para alojar las acciones sin partir los nombres.

## [1.1.0] · Alta de jugadores (HU02)

### Agregado
- Migración `db/migraciones/002_crud_jugadores.sql`: usuario `plantillas_app` (solo escribe en `jugadores`),
  clave automática con secuencia y reglas `UNIQUE (equipo, dorsal)` y nombre de al menos 3 caracteres.
- `POST /api/jugadores`: alta con validación en el servidor (400 con el error de cada campo, 409 si el dorsal ya existe
  en la selección, 201 con encabezado `Location`).
- Formulario modal de alta en React con validación en el cliente y aviso de confirmación.
- Pruebas automatizadas del backend con `node --test` y Supertest (`npm test`).

### Cambiado
- La API se conecta con `plantillas_app` en lugar del usuario de solo lectura `Mexico`.

## [1.0.0] · Consulta de plantillas (HU01)

### Agregado
- `GET /api/equipos` y `GET /api/jugadores?equipo=&posicion=`; vista de plantillas en React con filtros.
