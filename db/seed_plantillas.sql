-- HU01 · Consultar plantilla de jugadores
-- Amplia la tabla jugadores de la BD mundial con mas integrantes de cada seleccion
-- (dorsales usados en el Mundial Qatar 2022). Se ejecuta con un usuario con permiso de escritura.
INSERT INTO jugadores (clave, nombre_jugador, equipo, pais, posicion, dorsal) VALUES
  (13, 'Emiliano Martínez',  3, 'ARG', 'Portero',       23),
  (14, 'Ángel Di María',     3, 'ARG', 'Delantero',     11),
  (15, 'Enzo Fernández',     3, 'ARG', 'Mediocampista', 24),
  (16, 'Hugo Lloris',        4, 'FRA', 'Portero',        1),
  (17, 'Antoine Griezmann',  4, 'FRA', 'Mediocampista',  7),
  (18, 'Olivier Giroud',     4, 'FRA', 'Delantero',      9),
  (19, 'Hirving Lozano',     2, 'MEX', 'Delantero',     22),
  (20, 'Edson Álvarez',      2, 'MEX', 'Mediocampista',  4),
  (21, 'Yassine Bounou',    10, 'MAR', 'Portero',        1),
  (22, 'Hakim Ziyech',      10, 'MAR', 'Mediocampista',  7),
  (23, 'Dominik Livaković',  5, 'CRO', 'Portero',        1),
  (24, 'Ivan Perišić',       5, 'CRO', 'Mediocampista',  4),
  (25, 'Gavi',               6, 'ESP', 'Mediocampista',  9),
  (26, 'Rodri',              6, 'ESP', 'Mediocampista', 16),
  (27, 'Manuel Neuer',       7, 'GER', 'Portero',        1),
  (28, 'Thomas Müller',      7, 'GER', 'Delantero',     13),
  (29, 'Jude Bellingham',    8, 'ENG', 'Mediocampista', 22),
  (30, 'Bukayo Saka',        8, 'ENG', 'Delantero',     17),
  (31, 'Bruno Fernandes',    9, 'POR', 'Mediocampista',  8),
  (32, 'Bernardo Silva',     9, 'POR', 'Mediocampista', 10),
  (33, 'Almoez Ali',         1, 'QAT', 'Delantero',     19),
  (34, 'Hassan Al-Haydos',   1, 'QAT', 'Mediocampista', 10)
ON CONFLICT (clave) DO NOTHING;
