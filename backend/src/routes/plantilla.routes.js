import { Router } from 'express';
import {
  salud, listarEquipos, listarJugadores, crearJugador, obtenerJugador, actualizarJugador, eliminarJugador,
} from '../controllers/plantilla.controller.js';
import { iniciarSesion, sesionActual, cerrarSesion } from '../controllers/auth.controller.js';
import { listarUsuarios, listarRoles } from '../controllers/usuarios.controller.js';
import { autenticar, requierePermiso, limiteLogin } from '../auth/middleware.js';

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

router.get('/usuarios', requierePermiso('usuarios:ver'), listarUsuarios);
router.get('/roles', requierePermiso('usuarios:ver'), listarRoles);

export default router;
