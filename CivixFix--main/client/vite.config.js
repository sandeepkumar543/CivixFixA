import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-leaflet': ['leaflet', 'react-leaflet'],
          'vendor-recharts': ['recharts'],
          'vendor-icons': ['lucide-react']
        }
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'https://civixfix-backend.onrender.com',
        changeOrigin: true,
        secure: true
      },
      '/socket.io': {
        target: process.env.VITE_API_URL || 'https://civixfix-backend.onrender.com',
        ws: true,
        changeOrigin: true,
        secure: true
      }
    }
  }
});
