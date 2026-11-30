# Plantillas · Mundial Qatar 2022

Historia de usuario **HU01 · Consultar plantilla de jugadores**: como aficionado quiero consultar los
jugadores de cada selección, filtrando por posición, para conocer su plantilla en el Mundial.

Stack: **PostgreSQL 16** · **Node.js + Express** · **React + Vite**.

## Arranque

1. Base de datos (puerto 5433): contenedor `pg_plantillas`, restaurado desde el respaldo de la BD `mundial`
   y ampliado con `db/seed_plantillas.sql`.
2. API (puerto 4000):
   ```bash
   cd backend
   cp .env.example .env   # completar usuario y contraseña de solo lectura
   npm install
   npm run dev
   ```
3. Frontend (puerto 5173):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/salud` | Comprueba la conexión y el usuario de la base de datos |
| GET | `/api/equipos` | Selecciones con grupo, entrenador y número de jugadores |
| GET | `/api/jugadores?equipo=&posicion=` | Plantilla filtrada; 400 si un parámetro no es válido, 404 si la selección no existe |
