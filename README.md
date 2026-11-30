# Plantillas · Mundial Qatar 2022

Aplicación para consultar y administrar las plantillas de las selecciones del Mundial Qatar 2022.

| Historia | Descripción | Versión |
|---|---|---|
| HU01 | Consultar plantilla de jugadores (filtro por selección y posición) | 1.0.0 |
| HU02 | Registrar un jugador (alta con validación) | 1.1.0 |
| HU03 | Editar un jugador | 1.2.0 |
| HU04 | Dar de baja un jugador (con confirmación) | 1.3.0 |
| — | Pruebas automatizadas de interfaz y colección CRUD de Postman | 1.4.0 |

Stack: **PostgreSQL 16** · **Node.js + Express** · **React + Vite**. Cambios por versión en [CHANGELOG.md](CHANGELOG.md).

## Arranque

1. Base de datos (puerto 5433): contenedor `pg_plantillas` con la BD `mundial`, ampliada con
   `db/seed_plantillas.sql` y la migración `db/migraciones/002_crud_jugadores.sql`.
2. API (puerto 4000):
   ```bash
   cd backend
   cp .env.example .env   # completar la contraseña del usuario plantillas_app
   npm install
   npm run dev
   ```
3. Frontend (puerto 5173):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

> En Windows, si la ruta del proyecto es muy larga, trabaje desde una ruta corta (por ejemplo, `subst P: <carpeta>`).

## Endpoints

| Método | Ruta | Respuestas |
|---|---|---|
| GET | `/api/salud` | 200 con usuario y base de datos |
| GET | `/api/equipos` | 200 con selecciones, grupo, entrenador y número de jugadores |
| GET | `/api/jugadores?equipo=&posicion=` | 200; 400 parámetro inválido; 404 selección inexistente |
| GET | `/api/jugadores/:clave` | 200; 400 clave inválida; 404 no existe |
| POST | `/api/jugadores` | 201 + `Location`; 400 datos inválidos (`errores` por campo); 409 dorsal repetido |
| PUT | `/api/jugadores/:clave` | 200; 400; 404; 409 |
| DELETE | `/api/jugadores/:clave` | 200; 400 clave inválida; 404 no existe |

## Pruebas automatizadas

```bash
cd backend && npm test     # node --test + Supertest: validación e integración contra PostgreSQL
cd frontend && npm test    # Vitest + Testing Library: formulario, confirmación de baja y validación
```

Colecciones de Postman en `docs/postman/` (ejecutables con Newman).
