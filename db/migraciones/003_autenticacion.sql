-- Entrega 3 · Migracion 003: inicio de sesion con roles y permisos (RBAC).
-- Ejecutar como propietario de la base mundial. Las cuentas se crean despues con
-- backend/scripts/crear_usuarios.js, que guarda solo el hash bcrypt de cada contrasena.

-- 1. Catalogo de roles y permisos. Un rol agrupa permisos; un usuario tiene un rol.
CREATE TABLE roles (
  clave       SMALLSERIAL PRIMARY KEY,
  nombre      VARCHAR(20) NOT NULL UNIQUE,
  descripcion TEXT        NOT NULL
);

CREATE TABLE permisos (
  clave       SMALLSERIAL PRIMARY KEY,
  codigo      VARCHAR(40) NOT NULL UNIQUE CHECK (codigo ~ '^[a-z]+:[a-z]+$'),
  descripcion TEXT        NOT NULL
);

CREATE TABLE rol_permiso (
  rol     SMALLINT NOT NULL REFERENCES roles (clave)    ON DELETE CASCADE,
  permiso SMALLINT NOT NULL REFERENCES permisos (clave) ON DELETE CASCADE,
  PRIMARY KEY (rol, permiso)
);

-- 2. Usuarios de la aplicacion (no son usuarios de PostgreSQL)
CREATE TABLE usuarios (
  clave             SERIAL PRIMARY KEY,
  usuario           VARCHAR(30)  NOT NULL UNIQUE CHECK (usuario ~ '^[a-z0-9._-]{3,30}$'),
  nombre            VARCHAR(80)  NOT NULL,
  hash_contrasena   TEXT         NOT NULL CHECK (hash_contrasena LIKE '$2%'),  -- solo hashes bcrypt
  rol               SMALLINT     NOT NULL REFERENCES roles (clave),
  activo            BOOLEAN      NOT NULL DEFAULT TRUE,
  intentos_fallidos SMALLINT     NOT NULL DEFAULT 0,
  bloqueado_hasta   TIMESTAMPTZ,
  ultimo_acceso     TIMESTAMPTZ,
  creado            TIMESTAMPTZ  NOT NULL DEFAULT now()
);

INSERT INTO roles (nombre, descripcion) VALUES
  ('administrador', 'Control total: consulta, alta, edición y baja de jugadores, y revisión de usuarios'),
  ('capturista',    'Mantiene la plantilla: consulta, alta y edición de jugadores, sin dar de baja'),
  ('consultor',     'Solo consulta las plantillas');

INSERT INTO permisos (codigo, descripcion) VALUES
  ('jugadores:ver',      'Consultar selecciones y jugadores'),
  ('jugadores:crear',    'Registrar jugadores'),
  ('jugadores:editar',   'Editar jugadores'),
  ('jugadores:eliminar', 'Dar de baja jugadores'),
  ('usuarios:ver',       'Consultar usuarios, roles y permisos');

INSERT INTO rol_permiso (rol, permiso)
SELECT r.clave, p.clave
  FROM roles r JOIN permisos p ON
       r.nombre = 'administrador'
    OR (r.nombre = 'capturista' AND p.codigo IN ('jugadores:ver', 'jugadores:crear', 'jugadores:editar'))
    OR (r.nombre = 'consultor'  AND p.codigo =  'jugadores:ver');

-- 3. Vista de apoyo: permisos efectivos de cada usuario
CREATE VIEW v_permisos_usuario AS
SELECT u.clave, u.usuario, u.nombre, u.activo, r.nombre AS rol,
       COALESCE(array_agg(p.codigo ORDER BY p.codigo) FILTER (WHERE p.codigo IS NOT NULL), '{}') AS permisos
  FROM usuarios u
  JOIN roles r            ON r.clave = u.rol
  LEFT JOIN rol_permiso rp ON rp.rol = r.clave
  LEFT JOIN permisos p     ON p.clave = rp.permiso
 GROUP BY u.clave, r.nombre;

-- 4. Auditoria: la bitacora ahora guarda tambien que usuario de la aplicacion hizo el cambio.
--    La API lo envia en cada transaccion con set_config('app.usuario', ..., true).
ALTER TABLE bitacora ADD COLUMN usuario_app TEXT;

CREATE OR REPLACE FUNCTION fn_bitacora() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  pk TEXT := TG_ARGV[0];
BEGIN
  INSERT INTO bitacora (usuario, usuario_app, tabla, operacion, clave_registro, datos_anteriores, datos_nuevos)
  VALUES (session_user, NULLIF(current_setting('app.usuario', true), ''), TG_TABLE_NAME, TG_OP,
          CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ->> pk ELSE to_jsonb(NEW) ->> pk END,
          CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) END,
          CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) END);
  RETURN NULL;
END;
$$;

-- 5. Permisos minimos del usuario de la base que usa la API.
--    Puede leer roles y usuarios, pero solo actualizar los campos de control de acceso.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'plantillas_app') THEN
    GRANT SELECT ON roles, permisos, rol_permiso, usuarios, v_permisos_usuario TO plantillas_app;
    GRANT UPDATE (intentos_fallidos, bloqueado_hasta, ultimo_acceso) ON usuarios TO plantillas_app;
  END IF;
END $$;
