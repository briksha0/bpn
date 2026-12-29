import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Uncomment both lines below if your project uses Tailwind CSS v4 (@tailwindcss/vite):
// import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    // tailwindcss(),
  ],
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 4173,
    allowedHosts: ['.onrender.com'],
  },
});