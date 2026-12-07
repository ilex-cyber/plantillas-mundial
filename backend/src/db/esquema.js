// Esquema de la base de datos declarado con Drizzle ORM.
// Cada pgTable describe una tabla que ya existe en PostgreSQL (la estructura la crean los
// scripts SQL de db/; Drizzle no la modifica). Con este esquema las consultas se escriben en
// JavaScript con tipos de columna, y Drizzle genera el SQL parametrizado.
import { sql } from 'drizzle-orm';
import {
  pgTable, serial, smallserial, integer, smallint, varchar, char, text, boolean, timestamp, customType, primaryKey,
} from 'drizzle-orm/pg-core';

// PostgreSQL bytea <-> Buffer de Node (para las fotos de los jugadores)
const bytea = customType({ dataType: () => 'bytea' });

// ---------- Catalogo del Mundial ----------
export const pais = pgTable('pais', {
  clave: char('cla_pa', { length: 3 }).primaryKey(),
  nombre: varchar('nom_p', { length: 50 }).notNull(),
  confederacion: varchar('confederacion', { length: 10 }).notNull(),
});

export const entrenador = pgTable('entrenador', {
  clave: integer('clave').primaryKey(),
  nombre: varchar('nombre', { length: 60 }).notNull(),
  paisOrigen: char('pais_origen', { length: 3 }).notNull().references(() => pais.clave),
  edad: smallint('edad').notNull(),
  sexo: char('sexo', { length: 1 }).notNull(),
});

export const equipo = pgTable('equipo', {
  clave: integer('clave').primaryKey(),
  nombre: varchar('nom_equipo', { length: 50 }).notNull(),
  pais: char('pais', { length: 3 }).notNull().references(() => pais.clave),
  grupo: char('grupo', { length: 1 }).notNull(),
  sede: integer('sede').notNull(),
  entrenador: integer('entrenador').notNull().references(() => entrenador.clave),
});

export const jugadores = pgTable('jugadores', {
  clave: serial('clave').primaryKey(),
  nombre: varchar('nombre_jugador', { length: 60 }).notNull(),
  equipo: integer('equipo').notNull().references(() => equipo.clave),
  pais: char('pais', { length: 3 }).notNull().references(() => pais.clave),
  posicion: varchar('posicion', { length: 15 }).notNull(),
  dorsal: smallint('dorsal'),
  valoracion: smallint('valoracion').notNull().default(75),
  // Columna generada por PostgreSQL a partir de la valoracion: Drizzle nunca la escribe
  rareza: varchar('rareza', { length: 7 }).generatedAlwaysAs(sql`CASE
      WHEN valoracion >= 90 THEN 'leyenda' WHEN valoracion >= 85 THEN 'oro'
      WHEN valoracion >= 80 THEN 'plata' ELSE 'bronce' END`),
});

export const jugadorFoto = pgTable('jugador_foto', {
  jugador: integer('jugador').primaryKey().references(() => jugadores.clave, { onDelete: 'cascade' }),
  tipo: varchar('tipo', { length: 20 }).notNull(),
  datos: bytea('datos').notNull(),
  actualizada: timestamp('actualizada', { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Usuarios, roles y permisos ----------
export const roles = pgTable('roles', {
  clave: smallserial('clave').primaryKey(),
  nombre: varchar('nombre', { length: 20 }).notNull(),
  descripcion: text('descripcion').notNull().default(''),
  sistema: boolean('sistema').notNull().default(false),
});

export const permisos = pgTable('permisos', {
  clave: smallserial('clave').primaryKey(),
  codigo: varchar('codigo', { length: 40 }).notNull(),
  descripcion: text('descripcion').notNull(),
  sistema: boolean('sistema').notNull().default(false),
});

export const rolPermiso = pgTable('rol_permiso', {
  rol: smallint('rol').notNull().references(() => roles.clave),
  permiso: smallint('permiso').notNull().references(() => permisos.clave),
}, (t) => [primaryKey({ columns: [t.rol, t.permiso] })]);

export const usuarios = pgTable('usuarios', {
  clave: serial('clave').primaryKey(),
  usuario: varchar('usuario', { length: 30 }).notNull(),
  nombre: varchar('nombre', { length: 80 }).notNull(),
  hashContrasena: text('hash_contrasena').notNull(),
  rol: smallint('rol').notNull().references(() => roles.clave),
  activo: boolean('activo').notNull().default(true),
  intentosFallidos: smallint('intentos_fallidos').notNull().default(0),
  bloqueadoHasta: timestamp('bloqueado_hasta', { withTimezone: true }),
  ultimoAcceso: timestamp('ultimo_acceso', { withTimezone: true }),
  creado: timestamp('creado', { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Juego: album, sobres y plantillas del usuario ----------
export const juegoUsuario = pgTable('juego_usuario', {
  usuario: integer('usuario').primaryKey().references(() => usuarios.clave),
  sobresExtra: smallint('sobres_extra').notNull().default(2),
});

export const coleccion = pgTable('coleccion', {
  usuario: integer('usuario').notNull().references(() => usuarios.clave),
  jugador: integer('jugador').notNull().references(() => jugadores.clave),
  cantidad: smallint('cantidad').notNull(),
  obtenida: timestamp('obtenida', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.usuario, t.jugador] })]);

export const sobres = pgTable('sobres', {
  clave: serial('clave').primaryKey(),
  usuario: integer('usuario').notNull().references(() => usuarios.clave),
  tipo: varchar('tipo', { length: 6 }).notNull(),
  abierto: timestamp('abierto', { withTimezone: true }).notNull().defaultNow(),
  jugadores: integer('jugadores').array().notNull(),
});

export const plantillasUsuario = pgTable('plantillas_usuario', {
  clave: serial('clave').primaryKey(),
  usuario: integer('usuario').notNull().references(() => usuarios.clave),
  nombre: varchar('nombre', { length: 40 }).notNull(),
  formacion: varchar('formacion', { length: 7 }).notNull(),
  creada: timestamp('creada', { withTimezone: true }).notNull().defaultNow(),
  actualizada: timestamp('actualizada', { withTimezone: true }).notNull().defaultNow(),
});

export const plantillaPuesto = pgTable('plantilla_puesto', {
  plantilla: integer('plantilla').notNull().references(() => plantillasUsuario.clave, { onDelete: 'cascade' }),
  puesto: smallint('puesto').notNull(),
  jugador: integer('jugador').notNull().references(() => jugadores.clave),
}, (t) => [primaryKey({ columns: [t.plantilla, t.puesto] })]);
