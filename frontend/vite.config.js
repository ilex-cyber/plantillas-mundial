import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo, todo lo que empieza con /api se reenvia a la API Express (puerto 4000).
// Asi React usa rutas relativas y no necesita conocer la direccion del backend.
export default defineConfig({
  plugins: [react()],
  // Conserva la ruta con la que se abrio el proyecto (p. ej. una unidad corta como P:)
  resolve: { preserveSymlinks: true },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
