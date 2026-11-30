-- Plantillas Mundial · estructura y datos de la base mundial para un servidor nuevo (Neon o Docker).
-- Generado con: pg_dump --no-owner --no-privileges --exclude-table-data=usuarios --exclude-table-data=bitacora
-- Incluye las migraciones 002 y 003. Las cuentas se crean despues con npm run usuarios.
--
-- PostgreSQL database dump
--

\restrict RD4CYbHt8SkdW8nlzyhU7JTznbAlzg9Gp5wd1eslDj72U1qfSBwUz1SPpDJ7dSb

-- Dumped from database version 16.15 (Debian 16.15-1.pgdg13+2)
-- Dumped by pg_dump version 16.15 (Debian 16.15-1.pgdg13+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: fn_bitacora(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_bitacora() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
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


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: bitacora; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bitacora (
    id_bitacora bigint NOT NULL,
    fecha_hora timestamp(0) without time zone DEFAULT LOCALTIMESTAMP(0) NOT NULL,
    usuario text NOT NULL,
    tabla text NOT NULL,
    operacion text NOT NULL,
    clave_registro text,
    datos_anteriores jsonb,
    datos_nuevos jsonb,
    ip_cliente inet DEFAULT inet_client_addr(),
    usuario_app text,
    CONSTRAINT bitacora_operacion_check CHECK ((operacion = ANY (ARRAY['INSERT'::text, 'UPDATE'::text, 'DELETE'::text])))
);


--
-- Name: bitacora_id_bitacora_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.bitacora_id_bitacora_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: bitacora_id_bitacora_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.bitacora_id_bitacora_seq OWNED BY public.bitacora.id_bitacora;


--
-- Name: entrenador; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.entrenador (
    clave integer NOT NULL,
    nombre character varying(60) NOT NULL,
    pais_origen character(3) NOT NULL,
    edad smallint NOT NULL,
    sexo character(1) NOT NULL,
    CONSTRAINT entrenador_edad_check CHECK (((edad >= 18) AND (edad <= 90))),
    CONSTRAINT entrenador_sexo_check CHECK ((sexo = ANY (ARRAY['M'::bpchar, 'F'::bpchar])))
);


--
-- Name: equipo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.equipo (
    clave integer NOT NULL,
    nom_equipo character varying(50) NOT NULL,
    pais character(3) NOT NULL,
    grupo character(1) NOT NULL,
    sede integer NOT NULL,
    entrenador integer NOT NULL,
    CONSTRAINT equipo_grupo_check CHECK (((grupo >= 'A'::bpchar) AND (grupo <= 'H'::bpchar)))
);


--
-- Name: hospedaje; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hospedaje (
    clave integer NOT NULL,
    hotel character varying(80) NOT NULL,
    equipo integer NOT NULL,
    pais character(3) NOT NULL,
    ciudad character varying(40) NOT NULL
);


--
-- Name: jugadores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jugadores (
    clave integer NOT NULL,
    nombre_jugador character varying(60) NOT NULL,
    equipo integer NOT NULL,
    pais character(3) NOT NULL,
    posicion character varying(15) NOT NULL,
    dorsal smallint,
    CONSTRAINT jugadores_dorsal_check CHECK (((dorsal >= 1) AND (dorsal <= 26))),
    CONSTRAINT jugadores_nombre_chk CHECK ((length(TRIM(BOTH FROM nombre_jugador)) >= 3))
);


--
-- Name: jugadores_clave_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.jugadores_clave_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: jugadores_clave_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.jugadores_clave_seq OWNED BY public.jugadores.clave;


--
-- Name: pais; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pais (
    cla_pa character(3) NOT NULL,
    nom_p character varying(50) NOT NULL,
    confederacion character varying(10) NOT NULL
);


--
-- Name: partido; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partido (
    clave integer NOT NULL,
    fecha date NOT NULL,
    fase character varying(20) NOT NULL,
    equipo_local integer NOT NULL,
    equipo_visitante integer NOT NULL,
    goles_local smallint DEFAULT 0 NOT NULL,
    goles_visitante smallint DEFAULT 0 NOT NULL,
    penales character varying(10),
    sede integer NOT NULL,
    CONSTRAINT partido_check CHECK ((equipo_local <> equipo_visitante))
);


--
-- Name: permisos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permisos (
    clave smallint NOT NULL,
    codigo character varying(40) NOT NULL,
    descripcion text NOT NULL,
    CONSTRAINT permisos_codigo_check CHECK (((codigo)::text ~ '^[a-z]+:[a-z]+$'::text))
);


--
-- Name: permisos_clave_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.permisos_clave_seq
    AS smallint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: permisos_clave_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.permisos_clave_seq OWNED BY public.permisos.clave;


--
-- Name: rol_permiso; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rol_permiso (
    rol smallint NOT NULL,
    permiso smallint NOT NULL
);


--
-- Name: roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.roles (
    clave smallint NOT NULL,
    nombre character varying(20) NOT NULL,
    descripcion text NOT NULL
);


--
-- Name: roles_clave_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.roles_clave_seq
    AS smallint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: roles_clave_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.roles_clave_seq OWNED BY public.roles.clave;


--
-- Name: sede; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sede (
    clave integer NOT NULL,
    nombre_sede character varying(60) NOT NULL,
    lugar_sede character varying(40) NOT NULL,
    direccion character varying(120) NOT NULL,
    capacidad integer,
    CONSTRAINT sede_capacidad_check1 CHECK ((capacidad > 0))
)
PARTITION BY RANGE (clave);


--
-- Name: sede_por_lugar; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sede_por_lugar (
    clave integer NOT NULL,
    nombre_sede character varying(60) NOT NULL,
    lugar_sede character varying(40) NOT NULL,
    direccion character varying(120) NOT NULL,
    capacidad integer
)
PARTITION BY LIST (lugar_sede);


--
-- Name: sede_doha; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sede_doha (
    clave integer NOT NULL,
    nombre_sede character varying(60) NOT NULL,
    lugar_sede character varying(40) NOT NULL,
    direccion character varying(120) NOT NULL,
    capacidad integer
);


--
-- Name: sede_estadios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sede_estadios (
    clave integer NOT NULL,
    nombre_sede character varying(60) NOT NULL,
    lugar_sede character varying(40) NOT NULL,
    direccion character varying(120) NOT NULL,
    capacidad integer,
    CONSTRAINT sede_capacidad_check1 CHECK ((capacidad > 0))
);


--
-- Name: sede_fuera_doha; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sede_fuera_doha (
    clave integer NOT NULL,
    nombre_sede character varying(60) NOT NULL,
    lugar_sede character varying(40) NOT NULL,
    direccion character varying(120) NOT NULL,
    capacidad integer
);


--
-- Name: sede_otras; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sede_otras (
    clave integer NOT NULL,
    nombre_sede character varying(60) NOT NULL,
    lugar_sede character varying(40) NOT NULL,
    direccion character varying(120) NOT NULL,
    capacidad integer,
    CONSTRAINT sede_capacidad_check1 CHECK ((capacidad > 0))
);


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    clave integer NOT NULL,
    usuario character varying(30) NOT NULL,
    nombre character varying(80) NOT NULL,
    hash_contrasena text NOT NULL,
    rol smallint NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    intentos_fallidos smallint DEFAULT 0 NOT NULL,
    bloqueado_hasta timestamp with time zone,
    ultimo_acceso timestamp with time zone,
    creado timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT usuarios_hash_contrasena_check CHECK ((hash_contrasena ~~ '$2%'::text)),
    CONSTRAINT usuarios_usuario_check CHECK (((usuario)::text ~ '^[a-z0-9._-]{3,30}$'::text))
);


--
-- Name: usuarios_clave_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.usuarios_clave_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: usuarios_clave_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.usuarios_clave_seq OWNED BY public.usuarios.clave;


--
-- Name: v_permisos_usuario; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_permisos_usuario AS
SELECT
    NULL::integer AS clave,
    NULL::character varying(30) AS usuario,
    NULL::character varying(80) AS nombre,
    NULL::boolean AS activo,
    NULL::character varying(20) AS rol,
    NULL::character varying[] AS permisos;


--
-- Name: sede_doha; Type: TABLE ATTACH; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede_por_lugar ATTACH PARTITION public.sede_doha FOR VALUES IN ('Doha');


--
-- Name: sede_estadios; Type: TABLE ATTACH; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede ATTACH PARTITION public.sede_estadios FOR VALUES FROM (1) TO (9);


--
-- Name: sede_fuera_doha; Type: TABLE ATTACH; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede_por_lugar ATTACH PARTITION public.sede_fuera_doha DEFAULT;


--
-- Name: sede_otras; Type: TABLE ATTACH; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede ATTACH PARTITION public.sede_otras FOR VALUES FROM (9) TO (MAXVALUE);


--
-- Name: bitacora id_bitacora; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bitacora ALTER COLUMN id_bitacora SET DEFAULT nextval('public.bitacora_id_bitacora_seq'::regclass);


--
-- Name: jugadores clave; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jugadores ALTER COLUMN clave SET DEFAULT nextval('public.jugadores_clave_seq'::regclass);


--
-- Name: permisos clave; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permisos ALTER COLUMN clave SET DEFAULT nextval('public.permisos_clave_seq'::regclass);


--
-- Name: roles clave; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles ALTER COLUMN clave SET DEFAULT nextval('public.roles_clave_seq'::regclass);


--
-- Name: usuarios clave; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios ALTER COLUMN clave SET DEFAULT nextval('public.usuarios_clave_seq'::regclass);


--
-- Data for Name: entrenador; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.entrenador (clave, nombre, pais_origen, edad, sexo) FROM stdin;
1	Félix Sánchez Bas	ESP	46	M
2	Gerardo Martino	ARG	60	M
3	Lionel Scaloni	ARG	44	M
4	Didier Deschamps	FRA	54	M
5	Zlatko Dalić	CRO	56	M
6	Luis Enrique Martínez	ESP	52	M
7	Hansi Flick	GER	57	M
8	Gareth Southgate	ENG	52	M
9	Fernando Santos	POR	68	M
10	Walid Regragui	MAR	47	M
11	Hugo Broos	BEL	74	M
\.


--
-- Data for Name: equipo; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.equipo (clave, nom_equipo, pais, grupo, sede, entrenador) FROM stdin;
1	Qatar	QAT	A	2	1
2	México	MEX	C	8	2
3	Argentina	ARG	C	1	3
4	Francia	FRA	D	4	4
5	Croacia	CRO	F	2	5
6	España	ESP	E	5	6
7	Alemania	GER	E	7	7
8	Inglaterra	ENG	B	7	8
9	Portugal	POR	H	8	9
10	Marruecos	MAR	F	2	10
\.


--
-- Data for Name: hospedaje; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.hospedaje (clave, hotel, equipo, pais, ciudad) FROM stdin;
1	Marriott Marquis City Center	1	QAT	Doha
3	Residencia Universidad de Qatar	3	ARG	Doha
4	Al Messila Resort & Spa	4	FRA	Doha
5	Hilton Salwa Beach Resort	5	CRO	Abu Samra
7	Zulal Wellness Resort	7	GER	Al Ruwais
8	Souq Al Wakra Hotel	8	ENG	Al Wakrah
9	Al Samriya Autograph Collection	9	POR	Al Shahaniya
10	Wyndham Grand Regency Doha	10	MAR	Doha
6	Sheraton Grand Doha Resort	6	ESP	Doha
2	The Westin Doha Hotel & Spa	2	MEX	Doha
\.


--
-- Data for Name: jugadores; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.jugadores (clave, nombre_jugador, equipo, pais, posicion, dorsal) FROM stdin;
2	Guillermo Ochoa	2	MEX	Portero	13
3	Lionel Messi	3	ARG	Delantero	10
4	Kylian Mbappé	4	FRA	Delantero	10
5	Luka Modrić	5	CRO	Mediocampista	10
6	Pedri González	6	ESP	Mediocampista	26
7	Jamal Musiala	7	GER	Mediocampista	14
8	Harry Kane	8	ENG	Delantero	9
9	Cristiano Ronaldo	9	POR	Delantero	7
10	Achraf Hakimi	10	MAR	Defensa	2
1	Akram Afif	1	QAT	Delantero	11
11	Julián Álvarez	3	ARG	Delantero	9
13	Emiliano Martínez	3	ARG	Portero	23
14	Ángel Di María	3	ARG	Delantero	11
15	Enzo Fernández	3	ARG	Mediocampista	24
16	Hugo Lloris	4	FRA	Portero	1
17	Antoine Griezmann	4	FRA	Mediocampista	7
18	Olivier Giroud	4	FRA	Delantero	9
19	Hirving Lozano	2	MEX	Delantero	22
20	Edson Álvarez	2	MEX	Mediocampista	4
21	Yassine Bounou	10	MAR	Portero	1
22	Hakim Ziyech	10	MAR	Mediocampista	7
23	Dominik Livaković	5	CRO	Portero	1
24	Ivan Perišić	5	CRO	Mediocampista	4
25	Gavi	6	ESP	Mediocampista	9
26	Rodri	6	ESP	Mediocampista	16
27	Manuel Neuer	7	GER	Portero	1
28	Thomas Müller	7	GER	Delantero	13
29	Jude Bellingham	8	ENG	Mediocampista	22
30	Bukayo Saka	8	ENG	Delantero	17
31	Bruno Fernandes	9	POR	Mediocampista	8
32	Bernardo Silva	9	POR	Mediocampista	10
33	Almoez Ali	1	QAT	Delantero	19
34	Hassan Al-Haydos	1	QAT	Mediocampista	10
\.


--
-- Data for Name: pais; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.pais (cla_pa, nom_p, confederacion) FROM stdin;
QAT	Qatar	AFC
MEX	México	CONCACAF
ARG	Argentina	CONMEBOL
FRA	Francia	UEFA
CRO	Croacia	UEFA
ESP	España	UEFA
GER	Alemania	UEFA
ENG	Inglaterra	UEFA
POR	Portugal	UEFA
MAR	Marruecos	CAF
RSA	Sudáfrica	CAF
BEL	Bélgica	UEFA
\.


--
-- Data for Name: partido; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.partido (clave, fecha, fase, equipo_local, equipo_visitante, goles_local, goles_visitante, penales, sede) FROM stdin;
1	2022-11-23	Grupo F	10	5	0	0	\N	2
2	2022-11-26	Grupo C	3	2	2	0	\N	1
3	2022-11-27	Grupo E	6	7	1	1	\N	2
4	2022-12-06	Octavos	10	6	0	0	3-0	6
5	2022-12-10	Cuartos	10	9	1	0	\N	5
6	2022-12-10	Cuartos	8	4	1	2	\N	2
7	2022-12-13	Semifinal	3	5	3	0	\N	1
8	2022-12-14	Semifinal	4	10	2	0	\N	2
9	2022-12-17	Tercer lugar	5	10	2	1	\N	7
10	2022-12-18	Final	3	4	3	3	4-2	1
\.


--
-- Data for Name: permisos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.permisos (clave, codigo, descripcion) FROM stdin;
1	jugadores:ver	Consultar selecciones y jugadores
2	jugadores:crear	Registrar jugadores
3	jugadores:editar	Editar jugadores
4	jugadores:eliminar	Dar de baja jugadores
5	usuarios:ver	Consultar usuarios, roles y permisos
\.


--
-- Data for Name: rol_permiso; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.rol_permiso (rol, permiso) FROM stdin;
1	1
2	1
3	1
1	2
2	2
1	3
2	3
1	4
1	5
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.roles (clave, nombre, descripcion) FROM stdin;
1	administrador	Control total: consulta, alta, edición y baja de jugadores, y revisión de usuarios
2	capturista	Mantiene la plantilla: consulta, alta y edición de jugadores, sin dar de baja
3	consultor	Solo consulta las plantillas
\.


--
-- Data for Name: sede_doha; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sede_doha (clave, nombre_sede, lugar_sede, direccion, capacidad) FROM stdin;
5	Estadio Al Thumama	Doha	Al Thumama, Doha	44400
7	Estadio Internacional Khalifa	Doha	Aspire Zone, Al Waab St.	45857
8	Estadio 974	Doha	Ras Abu Aboud, Doha	44089
9	FIFA Fan Festival Al Bidda	Doha	Al Bidda Park, Corniche	40000
11	Doha Exhibition Center	Doha	Al Dafna, West Bay	\N
\.


--
-- Data for Name: sede_estadios; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sede_estadios (clave, nombre_sede, lugar_sede, direccion, capacidad) FROM stdin;
1	Estadio Lusail	Lusail	Lusail Boulevard, Lusail City	88966
2	Estadio Al Bayt	Al Khor	Al Khor Expressway, Al Khor	68895
3	Estadio Ahmad bin Ali	Al Rayyan	Al Rayyan Road, Umm Al Afaei	45032
4	Estadio Al Janoub	Al Wakrah	Al Wakrah Road, Al Wakrah	44325
5	Estadio Al Thumama	Doha	Al Thumama, Doha	44400
6	Estadio Education City	Al Rayyan	Education City, Al Luqta St.	44667
7	Estadio Internacional Khalifa	Doha	Aspire Zone, Al Waab St.	45857
8	Estadio 974	Doha	Ras Abu Aboud, Doha	44089
\.


--
-- Data for Name: sede_fuera_doha; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sede_fuera_doha (clave, nombre_sede, lugar_sede, direccion, capacidad) FROM stdin;
1	Estadio Lusail	Lusail	Lusail Boulevard, Lusail City	88966
2	Estadio Al Bayt	Al Khor	Al Khor Expressway, Al Khor	68895
3	Estadio Ahmad bin Ali	Al Rayyan	Al Rayyan Road, Umm Al Afaei	45032
4	Estadio Al Janoub	Al Wakrah	Al Wakrah Road, Al Wakrah	44325
10	Centro Nacional de Convenciones	Al Rayyan	Education City, Al Luqta St.	\N
6	Estadio Education City	Al Rayyan	Education City, Al Luqta St.	44667
\.


--
-- Data for Name: sede_otras; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sede_otras (clave, nombre_sede, lugar_sede, direccion, capacidad) FROM stdin;
9	FIFA Fan Festival Al Bidda	Doha	Al Bidda Park, Corniche	40000
10	Centro Nacional de Convenciones	Al Rayyan	Education City, Al Luqta St.	\N
11	Doha Exhibition Center	Doha	Al Dafna, West Bay	\N
\.


--
-- Name: bitacora_id_bitacora_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.bitacora_id_bitacora_seq', 93, true);


--
-- Name: jugadores_clave_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.jugadores_clave_seq', 72, true);


--
-- Name: permisos_clave_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.permisos_clave_seq', 5, true);


--
-- Name: roles_clave_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.roles_clave_seq', 3, true);


--
-- Name: usuarios_clave_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.usuarios_clave_seq', 3, true);


--
-- Name: bitacora bitacora_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bitacora
    ADD CONSTRAINT bitacora_pkey PRIMARY KEY (id_bitacora);


--
-- Name: entrenador entrenador_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entrenador
    ADD CONSTRAINT entrenador_pkey PRIMARY KEY (clave);


--
-- Name: equipo equipo_entrenador_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipo
    ADD CONSTRAINT equipo_entrenador_key UNIQUE (entrenador);


--
-- Name: equipo equipo_nom_equipo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipo
    ADD CONSTRAINT equipo_nom_equipo_key UNIQUE (nom_equipo);


--
-- Name: equipo equipo_pais_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipo
    ADD CONSTRAINT equipo_pais_key UNIQUE (pais);


--
-- Name: equipo equipo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipo
    ADD CONSTRAINT equipo_pkey PRIMARY KEY (clave);


--
-- Name: hospedaje hospedaje_equipo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospedaje
    ADD CONSTRAINT hospedaje_equipo_key UNIQUE (equipo);


--
-- Name: hospedaje hospedaje_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospedaje
    ADD CONSTRAINT hospedaje_pkey PRIMARY KEY (clave);


--
-- Name: jugadores jugadores_equipo_dorsal_uq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jugadores
    ADD CONSTRAINT jugadores_equipo_dorsal_uq UNIQUE (equipo, dorsal);


--
-- Name: jugadores jugadores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jugadores
    ADD CONSTRAINT jugadores_pkey PRIMARY KEY (clave);


--
-- Name: pais pais_nom_p_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pais
    ADD CONSTRAINT pais_nom_p_key UNIQUE (nom_p);


--
-- Name: pais pais_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pais
    ADD CONSTRAINT pais_pkey PRIMARY KEY (cla_pa);


--
-- Name: partido partido_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partido
    ADD CONSTRAINT partido_pkey PRIMARY KEY (clave);


--
-- Name: permisos permisos_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permisos
    ADD CONSTRAINT permisos_codigo_key UNIQUE (codigo);


--
-- Name: permisos permisos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permisos
    ADD CONSTRAINT permisos_pkey PRIMARY KEY (clave);


--
-- Name: rol_permiso rol_permiso_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rol_permiso
    ADD CONSTRAINT rol_permiso_pkey PRIMARY KEY (rol, permiso);


--
-- Name: roles roles_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_nombre_key UNIQUE (nombre);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (clave);


--
-- Name: sede_por_lugar sede_por_lugar_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede_por_lugar
    ADD CONSTRAINT sede_por_lugar_pkey PRIMARY KEY (clave, lugar_sede);


--
-- Name: sede_doha sede_doha_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede_doha
    ADD CONSTRAINT sede_doha_pkey PRIMARY KEY (clave, lugar_sede);


--
-- Name: sede sede_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede
    ADD CONSTRAINT sede_pkey PRIMARY KEY (clave);


--
-- Name: sede_estadios sede_estadios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede_estadios
    ADD CONSTRAINT sede_estadios_pkey PRIMARY KEY (clave);


--
-- Name: sede_fuera_doha sede_fuera_doha_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede_fuera_doha
    ADD CONSTRAINT sede_fuera_doha_pkey PRIMARY KEY (clave, lugar_sede);


--
-- Name: sede_otras sede_otras_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sede_otras
    ADD CONSTRAINT sede_otras_pkey PRIMARY KEY (clave);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (clave);


--
-- Name: usuarios usuarios_usuario_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_usuario_key UNIQUE (usuario);


--
-- Name: idx_jugadores_equipo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_jugadores_equipo ON public.jugadores USING btree (equipo);


--
-- Name: idx_jugadores_nombre; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_jugadores_nombre ON public.jugadores USING btree (nombre_jugador);


--
-- Name: sede_doha_pkey; Type: INDEX ATTACH; Schema: public; Owner: -
--

ALTER INDEX public.sede_por_lugar_pkey ATTACH PARTITION public.sede_doha_pkey;


--
-- Name: sede_estadios_pkey; Type: INDEX ATTACH; Schema: public; Owner: -
--

ALTER INDEX public.sede_pkey ATTACH PARTITION public.sede_estadios_pkey;


--
-- Name: sede_fuera_doha_pkey; Type: INDEX ATTACH; Schema: public; Owner: -
--

ALTER INDEX public.sede_por_lugar_pkey ATTACH PARTITION public.sede_fuera_doha_pkey;


--
-- Name: sede_otras_pkey; Type: INDEX ATTACH; Schema: public; Owner: -
--

ALTER INDEX public.sede_pkey ATTACH PARTITION public.sede_otras_pkey;


--
-- Name: v_permisos_usuario _RETURN; Type: RULE; Schema: public; Owner: -
--

CREATE OR REPLACE VIEW public.v_permisos_usuario AS
 SELECT u.clave,
    u.usuario,
    u.nombre,
    u.activo,
    r.nombre AS rol,
    COALESCE(array_agg(p.codigo ORDER BY p.codigo) FILTER (WHERE (p.codigo IS NOT NULL)), '{}'::character varying[]) AS permisos
   FROM (((public.usuarios u
     JOIN public.roles r ON ((r.clave = u.rol)))
     LEFT JOIN public.rol_permiso rp ON ((rp.rol = r.clave)))
     LEFT JOIN public.permisos p ON ((p.clave = rp.permiso)))
  GROUP BY u.clave, r.nombre;


--
-- Name: entrenador trg_bitacora_entrenador; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_bitacora_entrenador AFTER INSERT OR DELETE OR UPDATE ON public.entrenador FOR EACH ROW EXECUTE FUNCTION public.fn_bitacora('clave');


--
-- Name: equipo trg_bitacora_equipo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_bitacora_equipo AFTER INSERT OR DELETE OR UPDATE ON public.equipo FOR EACH ROW EXECUTE FUNCTION public.fn_bitacora('clave');


--
-- Name: hospedaje trg_bitacora_hospedaje; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_bitacora_hospedaje AFTER INSERT OR DELETE OR UPDATE ON public.hospedaje FOR EACH ROW EXECUTE FUNCTION public.fn_bitacora('clave');


--
-- Name: jugadores trg_bitacora_jugadores; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_bitacora_jugadores AFTER INSERT OR DELETE OR UPDATE ON public.jugadores FOR EACH ROW EXECUTE FUNCTION public.fn_bitacora('clave');


--
-- Name: pais trg_bitacora_pais; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_bitacora_pais AFTER INSERT OR DELETE OR UPDATE ON public.pais FOR EACH ROW EXECUTE FUNCTION public.fn_bitacora('cla_pa');


--
-- Name: partido trg_bitacora_partido; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_bitacora_partido AFTER INSERT OR DELETE OR UPDATE ON public.partido FOR EACH ROW EXECUTE FUNCTION public.fn_bitacora('clave');


--
-- Name: sede trg_bitacora_sede; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_bitacora_sede AFTER INSERT OR DELETE OR UPDATE ON public.sede FOR EACH ROW EXECUTE FUNCTION public.fn_bitacora('clave');


--
-- Name: entrenador entrenador_pais_origen_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entrenador
    ADD CONSTRAINT entrenador_pais_origen_fkey FOREIGN KEY (pais_origen) REFERENCES public.pais(cla_pa);


--
-- Name: equipo equipo_entrenador_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipo
    ADD CONSTRAINT equipo_entrenador_fkey FOREIGN KEY (entrenador) REFERENCES public.entrenador(clave);


--
-- Name: equipo equipo_pais_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipo
    ADD CONSTRAINT equipo_pais_fkey FOREIGN KEY (pais) REFERENCES public.pais(cla_pa);


--
-- Name: equipo equipo_sede_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipo
    ADD CONSTRAINT equipo_sede_fkey FOREIGN KEY (sede) REFERENCES public.sede(clave);


--
-- Name: hospedaje hospedaje_equipo_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospedaje
    ADD CONSTRAINT hospedaje_equipo_fkey FOREIGN KEY (equipo) REFERENCES public.equipo(clave);


--
-- Name: hospedaje hospedaje_pais_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospedaje
    ADD CONSTRAINT hospedaje_pais_fkey FOREIGN KEY (pais) REFERENCES public.pais(cla_pa);


--
-- Name: jugadores jugadores_equipo_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jugadores
    ADD CONSTRAINT jugadores_equipo_fkey FOREIGN KEY (equipo) REFERENCES public.equipo(clave);


--
-- Name: jugadores jugadores_pais_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jugadores
    ADD CONSTRAINT jugadores_pais_fkey FOREIGN KEY (pais) REFERENCES public.pais(cla_pa);


--
-- Name: partido partido_equipo_local_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partido
    ADD CONSTRAINT partido_equipo_local_fkey FOREIGN KEY (equipo_local) REFERENCES public.equipo(clave);


--
-- Name: partido partido_equipo_visitante_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partido
    ADD CONSTRAINT partido_equipo_visitante_fkey FOREIGN KEY (equipo_visitante) REFERENCES public.equipo(clave);


--
-- Name: partido partido_sede_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partido
    ADD CONSTRAINT partido_sede_fkey FOREIGN KEY (sede) REFERENCES public.sede(clave);


--
-- Name: rol_permiso rol_permiso_permiso_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rol_permiso
    ADD CONSTRAINT rol_permiso_permiso_fkey FOREIGN KEY (permiso) REFERENCES public.permisos(clave) ON DELETE CASCADE;


--
-- Name: rol_permiso rol_permiso_rol_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rol_permiso
    ADD CONSTRAINT rol_permiso_rol_fkey FOREIGN KEY (rol) REFERENCES public.roles(clave) ON DELETE CASCADE;


--
-- Name: usuarios usuarios_rol_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_rol_fkey FOREIGN KEY (rol) REFERENCES public.roles(clave);


--
-- PostgreSQL database dump complete
--

\unrestrict RD4CYbHt8SkdW8nlzyhU7JTznbAlzg9Gp5wd1eslDj72U1qfSBwUz1SPpDJ7dSb

