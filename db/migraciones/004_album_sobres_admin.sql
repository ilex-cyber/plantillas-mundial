-- Entrega 4 · Migracion 004: foto y valoracion de cada jugador, album coleccionable con sobres,
-- plantillas (alineaciones) de cada usuario y administracion completa de usuarios, roles y permisos.
-- Ejecutar como propietario de la base mundial:
--   psql -d mundial -f 004_album_sobres_admin.sql
-- En una base nueva (Docker) corre antes de 02_usuario_app.sql, por eso los GRANT de abajo
-- solo se aplican si plantillas_app ya existe; 02_usuario_app.sql los repite.

BEGIN;

-- 1. Jugadores: valoracion (50 a 99) y rareza calculada a partir de ella
ALTER TABLE jugadores
  ADD COLUMN valoracion SMALLINT NOT NULL DEFAULT 75 CHECK (valoracion BETWEEN 50 AND 99),
  ADD COLUMN rareza VARCHAR(7) GENERATED ALWAYS AS (
    CASE WHEN valoracion >= 90 THEN 'leyenda'
         WHEN valoracion >= 85 THEN 'oro'
         WHEN valoracion >= 80 THEN 'plata'
         ELSE 'bronce' END) STORED;

-- Foto de cada jugador en su propia tabla: asi la bitacora de jugadores no copia la imagen
-- en cada cambio y la consulta de la plantilla no carga bytes que no necesita.
CREATE TABLE jugador_foto (
  jugador     INTEGER     PRIMARY KEY REFERENCES jugadores (clave) ON DELETE CASCADE,
  tipo        VARCHAR(20) NOT NULL CHECK (tipo IN ('image/jpeg', 'image/png', 'image/webp')),
  datos       BYTEA       NOT NULL CHECK (octet_length(datos) <= 400000),
  actualizada TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Mas integrantes por seleccion (dorsales del Mundial Qatar 2022), para que el album
--    tenga variedad y se puedan armar alineaciones completas con defensas
INSERT INTO jugadores (nombre_jugador, equipo, pais, posicion, dorsal) VALUES
  ('Pedro Miguel',        1, 'QAT', 'Defensa',        2),
  ('Abdelkarim Hassan',   1, 'QAT', 'Defensa',        3),
  ('Karim Boudiaf',       1, 'QAT', 'Mediocampista', 12),
  ('Bassam Al-Rawi',      1, 'QAT', 'Defensa',       15),
  ('Boualem Khoukhi',     1, 'QAT', 'Defensa',       16),
  ('Meshaal Barsham',     1, 'QAT', 'Portero',       22),
  ('César Montes',        2, 'MEX', 'Defensa',        3),
  ('Alexis Vega',         2, 'MEX', 'Delantero',     10),
  ('Héctor Moreno',       2, 'MEX', 'Defensa',       15),
  ('Héctor Herrera',      2, 'MEX', 'Mediocampista', 16),
  ('Jorge Sánchez',       2, 'MEX', 'Defensa',       19),
  ('Jesús Gallardo',      2, 'MEX', 'Defensa',       23),
  ('Luis Chávez',         2, 'MEX', 'Mediocampista', 24),
  ('Rodrigo De Paul',     3, 'ARG', 'Mediocampista',  7),
  ('Marcos Acuña',        3, 'ARG', 'Defensa',        8),
  ('Cristian Romero',     3, 'ARG', 'Defensa',       13),
  ('Nicolás Otamendi',    3, 'ARG', 'Defensa',       19),
  ('Alexis Mac Allister', 3, 'ARG', 'Mediocampista', 20),
  ('Nahuel Molina',       3, 'ARG', 'Defensa',       26),
  ('Raphaël Varane',      4, 'FRA', 'Defensa',        4),
  ('Jules Koundé',        4, 'FRA', 'Defensa',        5),
  ('Aurélien Tchouaméni', 4, 'FRA', 'Mediocampista',  8),
  ('Ousmane Dembélé',     4, 'FRA', 'Delantero',     11),
  ('Dayot Upamecano',     4, 'FRA', 'Defensa',       18),
  ('Theo Hernández',      4, 'FRA', 'Defensa',       22),
  ('Dejan Lovren',        5, 'CRO', 'Defensa',        6),
  ('Mateo Kovačić',       5, 'CRO', 'Mediocampista',  8),
  ('Marcelo Brozović',    5, 'CRO', 'Mediocampista', 11),
  ('Borna Sosa',          5, 'CRO', 'Defensa',       19),
  ('Joško Gvardiol',      5, 'CRO', 'Defensa',       20),
  ('Josip Juranović',     5, 'CRO', 'Defensa',       22),
  ('Dani Carvajal',       6, 'ESP', 'Defensa',        2),
  ('Pau Torres',          6, 'ESP', 'Defensa',        4),
  ('Sergio Busquets',     6, 'ESP', 'Mediocampista',  5),
  ('Álvaro Morata',       6, 'ESP', 'Delantero',      7),
  ('Jordi Alba',          6, 'ESP', 'Defensa',       18),
  ('Unai Simón',          6, 'ESP', 'Portero',       23),
  ('Aymeric Laporte',     6, 'ESP', 'Defensa',       24),
  ('Antonio Rüdiger',     7, 'GER', 'Defensa',        2),
  ('David Raum',          7, 'GER', 'Defensa',        3),
  ('Joshua Kimmich',      7, 'GER', 'Mediocampista',  6),
  ('Kai Havertz',         7, 'GER', 'Delantero',      7),
  ('Niklas Süle',         7, 'GER', 'Defensa',       15),
  ('Leroy Sané',          7, 'GER', 'Delantero',     19),
  ('İlkay Gündoğan',      7, 'GER', 'Mediocampista', 21),
  ('Nico Schlotterbeck',  7, 'GER', 'Defensa',       23),
  ('Jordan Pickford',     8, 'ENG', 'Portero',        1),
  ('Kyle Walker',         8, 'ENG', 'Defensa',        2),
  ('Luke Shaw',           8, 'ENG', 'Defensa',        3),
  ('Declan Rice',         8, 'ENG', 'Mediocampista',  4),
  ('John Stones',         8, 'ENG', 'Defensa',        5),
  ('Harry Maguire',       8, 'ENG', 'Defensa',        6),
  ('Phil Foden',          8, 'ENG', 'Delantero',     20),
  ('Pepe',                9, 'POR', 'Defensa',        3),
  ('Rúben Dias',          9, 'POR', 'Defensa',        4),
  ('Raphaël Guerreiro',   9, 'POR', 'Defensa',        5),
  ('João Félix',          9, 'POR', 'Delantero',     11),
  ('Rafael Leão',         9, 'POR', 'Delantero',     15),
  ('João Cancelo',        9, 'POR', 'Defensa',       20),
  ('Diogo Costa',         9, 'POR', 'Portero',       22),
  ('Noussair Mazraoui',  10, 'MAR', 'Defensa',        3),
  ('Sofyan Amrabat',     10, 'MAR', 'Mediocampista',  4),
  ('Nayef Aguerd',       10, 'MAR', 'Defensa',        5),
  ('Romain Saïss',       10, 'MAR', 'Defensa',        6),
  ('Azzedine Ounahi',    10, 'MAR', 'Mediocampista',  8),
  ('Youssef En-Nesyri',  10, 'MAR', 'Delantero',     19)
ON CONFLICT (equipo, dorsal) DO NOTHING;

-- Valoraciones de juego (las que no aparecen se quedan en 75)
UPDATE jugadores j SET valoracion = v.valoracion
  FROM (VALUES
    ('Lionel Messi', 93), ('Kylian Mbappé', 92), ('Cristiano Ronaldo', 90), ('Luka Modrić', 90),
    ('Harry Kane', 89), ('Manuel Neuer', 88), ('Hugo Lloris', 86),
    ('Antoine Griezmann', 88), ('Achraf Hakimi', 86), ('Jude Bellingham', 86), ('Bruno Fernandes', 87),
    ('Bernardo Silva', 87), ('Pedri González', 86), ('Rodri', 87), ('Joshua Kimmich', 88),
    ('Jamal Musiala', 86), ('Thomas Müller', 85), ('Ángel Di María', 85), ('Emiliano Martínez', 85),
    ('Julián Álvarez', 83), ('Enzo Fernández', 82), ('Olivier Giroud', 82), ('Ivan Perišić', 82),
    ('Gavi', 82), ('Bukayo Saka', 85), ('Yassine Bounou', 85), ('Hakim Ziyech', 82),
    ('Dominik Livaković', 81), ('Hirving Lozano', 82), ('Edson Álvarez', 80), ('Guillermo Ochoa', 79),
    ('Akram Afif', 77), ('Almoez Ali', 76), ('Hassan Al-Haydos', 73),
    ('Rodrigo De Paul', 84), ('Cristian Romero', 84), ('Nicolás Otamendi', 81), ('Alexis Mac Allister', 82),
    ('Nahuel Molina', 80), ('Marcos Acuña', 79), ('Raphaël Varane', 85), ('Jules Koundé', 84),
    ('Aurélien Tchouaméni', 84), ('Ousmane Dembélé', 85), ('Dayot Upamecano', 82), ('Theo Hernández', 85),
    ('Mateo Kovačić', 84), ('Marcelo Brozović', 85), ('Joško Gvardiol', 84), ('Dejan Lovren', 78),
    ('Borna Sosa', 78), ('Josip Juranović', 78), ('Dani Carvajal', 84), ('Pau Torres', 82),
    ('Sergio Busquets', 86), ('Álvaro Morata', 82), ('Jordi Alba', 83), ('Unai Simón', 83),
    ('Aymeric Laporte', 85), ('Antonio Rüdiger', 85), ('David Raum', 79), ('Kai Havertz', 83),
    ('Niklas Süle', 82), ('Leroy Sané', 84), ('İlkay Gündoğan', 86), ('Nico Schlotterbeck', 79),
    ('Jordan Pickford', 83), ('Kyle Walker', 85), ('Luke Shaw', 82), ('Declan Rice', 84),
    ('John Stones', 84), ('Harry Maguire', 79), ('Phil Foden', 86), ('Pepe', 81), ('Rúben Dias', 88),
    ('Raphaël Guerreiro', 82), ('João Félix', 84), ('Rafael Leão', 85), ('João Cancelo', 86),
    ('Diogo Costa', 83), ('Noussair Mazraoui', 80), ('Sofyan Amrabat', 81), ('Nayef Aguerd', 79),
    ('Romain Saïss', 78), ('Azzedine Ounahi', 77), ('Youssef En-Nesyri', 79),
    ('César Montes', 76), ('Alexis Vega', 77), ('Héctor Moreno', 74), ('Héctor Herrera', 77),
    ('Jorge Sánchez', 74), ('Jesús Gallardo', 74), ('Luis Chávez', 76),
    ('Pedro Miguel', 70), ('Abdelkarim Hassan', 71), ('Karim Boudiaf', 70), ('Bassam Al-Rawi', 70),
    ('Boualem Khoukhi', 71), ('Meshaal Barsham', 70)
  ) AS v (nombre, valoracion)
 WHERE j.nombre_jugador = v.nombre;

-- 3. Juego: album, sobres y plantillas de cada usuario
CREATE TABLE juego_usuario (               -- sobres extra ganados (bienvenida y canjes de repetidas)
  usuario      INTEGER  PRIMARY KEY REFERENCES usuarios (clave) ON DELETE CASCADE,
  sobres_extra SMALLINT NOT NULL DEFAULT 2 CHECK (sobres_extra >= 0)
);

CREATE TABLE coleccion (                   -- estampas que tiene cada usuario (cantidad > 1 = repetidas)
  usuario  INTEGER     NOT NULL REFERENCES usuarios (clave)  ON DELETE CASCADE,
  jugador  INTEGER     NOT NULL REFERENCES jugadores (clave) ON DELETE CASCADE,
  cantidad SMALLINT    NOT NULL CHECK (cantidad > 0),
  obtenida TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (usuario, jugador)
);

CREATE TABLE sobres (                      -- historial de sobres abiertos
  clave     SERIAL      PRIMARY KEY,
  usuario   INTEGER     NOT NULL REFERENCES usuarios (clave) ON DELETE CASCADE,
  tipo      VARCHAR(6)  NOT NULL CHECK (tipo IN ('diario', 'extra')),
  abierto   TIMESTAMPTZ NOT NULL DEFAULT now(),
  jugadores INTEGER[]   NOT NULL
);
CREATE INDEX sobres_usuario_abierto_idx ON sobres (usuario, abierto);

CREATE TABLE plantillas_usuario (          -- alineaciones que arma cada usuario con su coleccion
  clave       SERIAL      PRIMARY KEY,
  usuario     INTEGER     NOT NULL REFERENCES usuarios (clave) ON DELETE CASCADE,
  nombre      VARCHAR(40) NOT NULL CHECK (length(trim(nombre)) >= 3),
  formacion   VARCHAR(7)  NOT NULL CHECK (formacion IN ('4-3-3', '4-4-2', '3-5-2', '4-2-3-1', '5-3-2')),
  creada      TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizada TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (usuario, nombre)
);

CREATE TABLE plantilla_puesto (            -- quien juega en cada uno de los 11 puestos
  plantilla INTEGER  NOT NULL REFERENCES plantillas_usuario (clave) ON DELETE CASCADE,
  puesto    SMALLINT NOT NULL CHECK (puesto BETWEEN 0 AND 10),
  jugador   INTEGER  NOT NULL REFERENCES jugadores (clave) ON DELETE CASCADE,
  PRIMARY KEY (plantilla, puesto),
  UNIQUE (plantilla, jugador)
);

-- 4. Administracion de roles y permisos: los que usa el codigo de la API son "de sistema"
ALTER TABLE roles    ADD COLUMN sistema BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE permisos ADD COLUMN sistema BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE roles    ALTER COLUMN descripcion SET DEFAULT '';

INSERT INTO permisos (codigo, descripcion) VALUES
  ('usuarios:crear',    'Dar de alta cuentas de usuario'),
  ('usuarios:editar',   'Editar cuentas: nombre, rol, estado y contraseña'),
  ('usuarios:eliminar', 'Eliminar cuentas de usuario'),
  ('roles:gestionar',   'Crear, editar y eliminar roles y permisos'),
  ('juego:jugar',       'Abrir sobres, llenar el álbum y armar plantillas propias')
ON CONFLICT (codigo) DO NOTHING;

UPDATE permisos SET sistema = TRUE;           -- todos los que existen hasta aqui los revisa la API
UPDATE roles    SET sistema = TRUE WHERE nombre = 'administrador';
UPDATE roles SET descripcion = 'Control total: jugadores, usuarios, roles y permisos'
 WHERE nombre = 'administrador';

INSERT INTO rol_permiso (rol, permiso)
SELECT r.clave, p.clave
  FROM roles r JOIN permisos p ON
       r.nombre = 'administrador'
    OR (r.nombre IN ('capturista', 'consultor') AND p.codigo = 'juego:jugar')
ON CONFLICT DO NOTHING;

-- 5. Auditoria de la administracion. La copia de usuarios nunca incluye el hash de la contrasena,
--    y el inicio de sesion (que solo toca ultimo_acceso e intentos) no genera registros.
CREATE FUNCTION fn_bitacora_usuarios() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO bitacora (usuario, usuario_app, tabla, operacion, clave_registro, datos_anteriores, datos_nuevos)
  VALUES (session_user, NULLIF(current_setting('app.usuario', true), ''), TG_TABLE_NAME, TG_OP,
          CASE WHEN TG_OP = 'DELETE' THEN OLD.clave ELSE NEW.clave END::text,
          CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) - 'hash_contrasena' END,
          CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) - 'hash_contrasena' END);
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_bitacora_usuarios
  AFTER INSERT OR DELETE OR UPDATE OF usuario, nombre, rol, activo, hash_contrasena ON usuarios
  FOR EACH ROW EXECUTE FUNCTION fn_bitacora_usuarios();
CREATE TRIGGER trg_bitacora_roles
  AFTER INSERT OR UPDATE OR DELETE ON roles FOR EACH ROW EXECUTE FUNCTION fn_bitacora('clave');
CREATE TRIGGER trg_bitacora_permisos
  AFTER INSERT OR UPDATE OR DELETE ON permisos FOR EACH ROW EXECUTE FUNCTION fn_bitacora('clave');
CREATE TRIGGER trg_bitacora_rol_permiso
  AFTER INSERT OR DELETE ON rol_permiso FOR EACH ROW EXECUTE FUNCTION fn_bitacora('rol');

-- 6. Permisos del usuario de la API para las nuevas funciones
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'plantillas_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON jugador_foto, juego_usuario, coleccion, sobres,
                                            plantillas_usuario, plantilla_puesto TO plantillas_app;
    GRANT USAGE ON SEQUENCE sobres_clave_seq, plantillas_usuario_clave_seq TO plantillas_app;
    GRANT INSERT, DELETE ON usuarios, roles, permisos, rol_permiso TO plantillas_app;
    GRANT UPDATE (usuario, nombre, rol, activo, hash_contrasena) ON usuarios TO plantillas_app;
    GRANT UPDATE (nombre, descripcion) ON roles TO plantillas_app;
    GRANT UPDATE (codigo, descripcion) ON permisos TO plantillas_app;
    GRANT USAGE ON SEQUENCE usuarios_clave_seq, roles_clave_seq, permisos_clave_seq TO plantillas_app;
  END IF;
END $$;

COMMIT;
