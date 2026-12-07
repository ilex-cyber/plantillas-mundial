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
-- Album, sobres, plantillas de usuario y administracion de cuentas (Entrega 4, migracion 004)
GRANT SELECT, INSERT, UPDATE, DELETE ON jugador_foto, juego_usuario, coleccion, sobres,
                                        plantillas_usuario, plantilla_puesto TO plantillas_app;
GRANT USAGE ON SEQUENCE sobres_clave_seq, plantillas_usuario_clave_seq TO plantillas_app;
GRANT INSERT, DELETE ON usuarios, roles, permisos, rol_permiso TO plantillas_app;
GRANT UPDATE (usuario, nombre, rol, activo, hash_contrasena) ON usuarios TO plantillas_app;
GRANT UPDATE (nombre, descripcion) ON roles TO plantillas_app;
GRANT UPDATE (codigo, descripcion) ON permisos TO plantillas_app;
GRANT USAGE ON SEQUENCE usuarios_clave_seq, roles_clave_seq, permisos_clave_seq TO plantillas_app;
