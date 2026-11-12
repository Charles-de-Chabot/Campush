import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: '0.0.0.0',
    allowedHosts: true,
    watch: {
      usePolling: true, // Garantit le hot-reload sous Docker / WSL2
    },
    proxy: {
      '/api': {
        target: 'http://server:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://server:5000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://server:5000',
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
