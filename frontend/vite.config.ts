import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'tunnel-keepalive',
      configureServer(server) {
        if (server.httpServer && 'keepAliveTimeout' in server.httpServer) {
          // Keep pooled tunnel sockets open past Node's default 5s HTTP keep-alive cutoff.
          server.httpServer.keepAliveTimeout = 600_000;
          server.httpServer.headersTimeout = 605_000;
        }
      },
      configurePreviewServer(server) {
        if (server.httpServer && 'keepAliveTimeout' in server.httpServer) {
          server.httpServer.keepAliveTimeout = 600_000;
          server.httpServer.headersTimeout = 605_000;
        }
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(__dirname, '../shared'),
    },
  },
  preview: {
    host: true,
    port: 5173,
    allowedHosts: ['.loca.lt'],
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        xfwd: true,
      },
    },
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: ['.loca.lt'],
    fs: {
      allow: [
        path.resolve(__dirname, '.'),
        path.resolve(__dirname, '../shared'),
      ],
    },
    hmr: process.env.VITE_DISABLE_HMR === '1' ? false : undefined,
    warmup: {
      clientFiles: [
        './src/main.tsx',
        './src/App.tsx',
        './src/context/AppContext.tsx',
        './src/lib/api.ts',
        './src/lib/preferences.ts',
        './src/components/CyberIcons.tsx',
        './src/components/SpatialLayout.tsx',
        './src/components/three/CyberGuardianFallback.tsx',
        './src/pages/SplashScreen.tsx',
        './src/pages/AuthPage.tsx',
        './src/pages/DashboardPage.tsx',
      ],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        xfwd: true,
      },
    },
  },
});
