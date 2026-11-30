import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import plantillaRoutes from './routes/plantilla.routes.js';

const app = express();

app.use(helmet());                                         // encabezados HTTP de seguridad
app.use(cors({ origin: process.env.CORS_ORIGIN }));        // solo el frontend puede leer las respuestas
app.use(morgan(':method :url :status :response-time ms')); // registro de cada peticion
app.use(express.json());

app.use('/api', plantillaRoutes);

// Ruta inexistente
app.use((req, res) => {
  res.status(404).json({ ok: false, error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
});

// Manejador central de errores: el detalle se registra en el servidor, no se expone al cliente
app.use((err, req, res, next) => {
  console.error('[api] Error al consultar PostgreSQL:', err.message);
  res.status(500).json({ ok: false, error: 'Error interno al consultar la base de datos' });
});

export default app;
