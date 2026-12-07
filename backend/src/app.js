import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import plantillaRoutes from './routes/plantilla.routes.js';

const app = express();

// En Render la peticion llega a traves de un proxy: asi Express conoce la IP real del cliente
// (para el limite de intentos de login) y sabe que la conexion original fue HTTPS.
app.set('trust proxy', 1);
app.use(helmet());                                         // encabezados HTTP de seguridad
if (process.env.CORS_ORIGIN) {                             // solo si el frontend vive en otro origen
  app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
}
if (!process.env.NODE_TEST_CONTEXT) {                        // durante las pruebas no se registra
  app.use(morgan(':method :url :status :response-time ms')); // registro de cada peticion
}
// Las fotos viajan en base64 (max. 400 KB de imagen): solo esa ruta admite un cuerpo grande
app.use('/api/jugadores/:clave/foto', express.json({ limit: '600kb' }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.use('/api', plantillaRoutes);

// Ruta de la API inexistente
app.use('/api', (req, res) => {
  res.status(404).json({ ok: false, error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
});

// En produccion, la misma app sirve el React compilado (frontend/dist): una sola URL para todo.
const DIST = process.env.FRONTEND_DIST ?? fileURLToPath(new URL('../../frontend/dist', import.meta.url));
if (existsSync(join(DIST, 'index.html'))) {
  app.use(express.static(DIST, { maxAge: '1h', index: false }));
  app.get('*', (req, res) => res.sendFile(join(DIST, 'index.html')));
}

app.use((req, res) => {
  res.status(404).json({ ok: false, error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
});

// Manejador central de errores: el detalle se registra en el servidor, no se expone al cliente
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'El cuerpo de la petición no es un JSON válido' });
  }
  console.error('[api] Error:', err.message);
  res.status(500).json({ ok: false, error: 'Error interno del servidor' });
});

export default app;
