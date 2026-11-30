import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import plantillaRoutes from './routes/plantilla.routes.js';

const app = express();

app.use(helmet());                                         // encabezados HTTP de seguridad
app.use(cors({ origin: process.env.CORS_ORIGIN }));        // solo el frontend puede leer las respuestas
if (!process.env.NODE_TEST_CONTEXT) {                        // durante las pruebas no se registra
  app.use(morgan(':method :url :status :response-time ms')); // registro de cada peticion
}
app.use(express.json({ limit: '10kb' }));

app.use('/api', plantillaRoutes);

// Ruta inexistente
app.use((req, res) => {
  res.status(404).json({ ok: false, error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
});

// Manejador central de errores: el detalle se registra en el servidor, no se expone al cliente
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'El cuerpo de la petición no es un JSON válido' });
  }
  console.error('[api] Error al consultar PostgreSQL:', err.message);
  res.status(500).json({ ok: false, error: 'Error interno al consultar la base de datos' });
});

export default app;
