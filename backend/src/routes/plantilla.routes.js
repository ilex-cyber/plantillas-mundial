import { Router } from 'express';
import {
  salud, listarEquipos, listarJugadores, crearJugador, obtenerJugador, actualizarJugador,
} from '../controllers/plantilla.controller.js';

// Las rutas solo asocian URL y metodo con su controlador
const router = Router();

router.get('/salud', salud);
router.get('/equipos', listarEquipos);
router.get('/jugadores', listarJugadores);
router.post('/jugadores', crearJugador);
router.get('/jugadores/:clave', obtenerJugador);
router.put('/jugadores/:clave', actualizarJugador);

export default router;
