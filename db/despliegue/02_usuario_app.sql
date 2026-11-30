-- Plantillas Mundial · usuario de PostgreSQL con el que se conecta la API (minimo privilegio).
-- Uso: psql "<url del propietario>" -v clave_app='<contrasena>' -f 02_usuario_app.sql
-- La contrasena llega como variable de psql: no queda escrita en el repositorio.
\set ON_ERROR_STOP on

SELECT format('CREATE ROLE plantillas_app LOGIN PASSWORD %L', :'clave_app')
 WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'plantillas_app') \gexec
SELECT format('ALTER ROLE plantillas_app PASSWORD %L', :'clave_app') \gexec

SELECT format('GRANT CONNECT ON DATABASE %I TO plantillas_app', current_database()) \gexec
GRANT USAGE ON SCHEMA public TO plantillas_app;

-- Catalogos: solo lectura
GRANT SELECT ON equipo, pais, entrenador TO plantillas_app;
-- Jugadores: CRUD completo (Entrega 2)
GRANT SELECT, INSERT, UPDATE, DELETE ON jugadores TO plantillas_app;
GRANT USAGE ON SEQUENCE jugadores_clave_seq TO plantillas_app;
-- Inicio de sesion (Entrega 3): lee roles y cuentas; solo actualiza los campos de control de acceso
GRANT SELECT ON roles, permisos, rol_permiso, usuarios, v_permisos_usuario TO plantillas_app;
GRANT UPDATE (intentos_fallidos, bloqueado_hasta, ultimo_acceso) ON usuarios TO plantillas_app;
