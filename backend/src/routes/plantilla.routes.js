import { Router } from 'express';
import {
  salud, listarEquipos, listarJugadores, crearJugador, obtenerJugador, actualizarJugador, eliminarJugador,
} from '../controllers/plantilla.controller.js';
import { iniciarSesion, sesionActual, cerrarSesion } from '../controllers/auth.controller.js';
import {
  listarUsuarios, crearUsuario, actualizarUsuario, eliminarUsuario,
  listarRoles, crearRol, actualizarRol, eliminarRol, crearPermiso, actualizarPermiso, eliminarPermiso,
} from '../controllers/usuarios.controller.js';
import { obtenerFoto, guardarFoto, eliminarFoto } from '../controllers/fotos.controller.js';
import {
  estado, album, abrirSobre, canjearRepetidas, ranking,
  listarPlantillas, crearPlantilla, actualizarPlantilla, eliminarPlantilla,
} from '../controllers/juego.controller.js';
import { autenticar, requierePermiso, requiereAlguno, limiteLogin } from '../auth/middleware.js';

// Las rutas asocian URL y metodo con su controlador, y declaran que permiso exige cada una
const router = Router();

// Publicas
router.get('/salud', salud);
router.post('/auth/login', limiteLogin, iniciarSesion);
router.post('/auth/logout', cerrarSesion);

// Todo lo que sigue exige una sesion valida (401 si no la hay)
router.use(autenticar);
router.get('/auth/sesion', sesionActual);

// Cada accion exige su permiso (403 si el rol no lo tiene)
router.get('/equipos', requierePermiso('jugadores:ver'), listarEquipos);
router.get('/jugadores', requierePermiso('jugadores:ver'), listarJugadores);
router.get('/jugadores/:clave', requierePermiso('jugadores:ver'), obtenerJugador);
router.post('/jugadores', requierePermiso('jugadores:crear'), crearJugador);
router.put('/jugadores/:clave', requierePermiso('jugadores:editar'), actualizarJugador);
router.delete('/jugadores/:clave', requierePermiso('jugadores:eliminar'), eliminarJugador);

// Foto de cada jugador: se ve en la plantilla y en el album; la suben quienes editan jugadores
router.get('/jugadores/:clave/foto', requiereAlguno('jugadores:ver', 'juego:jugar'), obtenerFoto);
router.put('/jugadores/:clave/foto', requierePermiso('jugadores:editar'), guardarFoto);
router.delete('/jugadores/:clave/foto', requierePermiso('jugadores:editar'), eliminarFoto);

// Administracion de cuentas, roles y permisos
router.get('/usuarios', requierePermiso('usuarios:ver'), listarUsuarios);
router.post('/usuarios', requierePermiso('usuarios:crear'), crearUsuario);
router.put('/usuarios/:clave', requierePermiso('usuarios:editar'), actualizarUsuario);
router.delete('/usuarios/:clave', requierePermiso('usuarios:eliminar'), eliminarUsuario);
router.get('/roles', requierePermiso('usuarios:ver'), listarRoles);
router.post('/roles', requierePermiso('roles:gestionar'), crearRol);
router.put('/roles/:clave', requierePermiso('roles:gestionar'), actualizarRol);
router.delete('/roles/:clave', requierePermiso('roles:gestionar'), eliminarRol);
router.post('/permisos', requierePermiso('roles:gestionar'), crearPermiso);
router.put('/permisos/:clave', requierePermiso('roles:gestionar'), actualizarPermiso);
router.delete('/permisos/:clave', requierePermiso('roles:gestionar'), eliminarPermiso);

// Juego: album, sobres y plantillas propias (cada usuario solo ve y cambia lo suyo)
router.use('/juego', requierePermiso('juego:jugar'));
router.get('/juego/estado', estado);
router.get('/juego/album', album);
router.post('/juego/sobres', abrirSobre);
router.post('/juego/canje', canjearRepetidas);
router.get('/juego/ranking', ranking);
router.get('/juego/plantillas', listarPlantillas);
router.post('/juego/plantillas', crearPlantilla);
router.put('/juego/plantillas/:clave', actualizarPlantilla);
router.delete('/juego/plantillas/:clave', eliminarPlantilla);

export default router;
