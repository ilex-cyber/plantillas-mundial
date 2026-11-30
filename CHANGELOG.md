# Registro de cambios

Formato basado en *Keep a Changelog*; versiones con *Versionado Semántico*.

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
