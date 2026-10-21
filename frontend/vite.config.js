import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' permite servir la carpeta dist desde cualquier ruta (se usa HashRouter).
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js',
    css: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/main.jsx', 'src/setupTests.js', 'src/data/**', 'src/__tests__/**'],
    },
  },
});
