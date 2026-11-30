import { Router } from 'express';
import { salud, listarEquipos, listarJugadores } from '../controllers/plantilla.controller.js';

// Las rutas solo asocian URL y metodo con su controlador
const router = Router();

router.get('/salud', salud);
router.get('/equipos', listarEquipos);
router.get('/jugadores', listarJugadores);

export default router;
