import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Configuracion de las pruebas automatizadas de la interfaz (Vitest + Testing Library en jsdom)
export default defineConfig({
  plugins: [react()],
  resolve: { preserveSymlinks: true },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    include: ['src/**/*.test.{js,jsx}'],
  },
});
