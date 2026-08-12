import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Sin caché offline: los redeploys se ven al instante y nunca hay pantalla
      // en blanco por caché vieja. Este SW "autodestructivo" además elimina
      // cualquier service worker anterior en los dispositivos que ya lo tuvieran.
      selfDestroying: true,
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Cazadores del Tesoro en Cádiz',
        short_name: 'Cazadores',
        description: 'La búsqueda del tesoro de Iago por Cádiz',
        theme_color: '#e2543f',
        background_color: '#f6e6c8',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: { navigateFallback: 'index.html' },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
