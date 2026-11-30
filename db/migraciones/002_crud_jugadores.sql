-- Entrega 2 · Migracion 002: preparar la tabla jugadores para alta, edicion y baja.
-- Ejecutar como postgres sobre la base mundial:
--   psql -d mundial -v clave_app='<contrasena>' -f 002_crud_jugadores.sql

-- 1. Usuario de la aplicacion: lee los catalogos y solo puede escribir en jugadores
SELECT format('CREATE ROLE plantillas_app LOGIN PASSWORD %L', :'clave_app') \gexec
GRANT CONNECT ON DATABASE mundial TO plantillas_app;
GRANT USAGE ON SCHEMA public TO plantillas_app;
GRANT SELECT ON equipo, pais, entrenador TO plantillas_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON jugadores TO plantillas_app;

-- 2. Clave automatica para las altas (la tabla original usa claves capturadas a mano)
CREATE SEQUENCE jugadores_clave_seq OWNED BY jugadores.clave;
SELECT setval('jugadores_clave_seq', (SELECT MAX(clave) FROM jugadores));
ALTER TABLE jugadores ALTER COLUMN clave SET DEFAULT nextval('jugadores_clave_seq');
GRANT USAGE ON SEQUENCE jugadores_clave_seq TO plantillas_app;

-- 3. Reglas de negocio en la base de datos (ultima linea de defensa de la validacion)
ALTER TABLE jugadores
  ADD CONSTRAINT jugadores_equipo_dorsal_uq UNIQUE (equipo, dorsal);
ALTER TABLE jugadores
  ADD CONSTRAINT jugadores_nombre_chk CHECK (length(trim(nombre_jugador)) >= 3);
