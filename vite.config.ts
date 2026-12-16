import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Base de produção para GitHub Pages por projeto. As rotas usam HashRouter,
// portanto o fragmento da URL não repete o basename do servidor.
export default defineConfig({
  base: '/iso27001-implementation-hub/',
  plugins: [react(), tailwindcss()],
  build: { target: 'es2023', sourcemap: false },
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    css: false,
  },
});
