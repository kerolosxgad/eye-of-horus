import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'icon.svg'],
      manifest: {
        name: 'Eye of Horus — Live Satellite Map',
        short_name: 'Eye of Horus',
        description: 'A live 3D map of the satellites and space debris orbiting Earth.',
        theme_color: '#05070d',
        background_color: '#05070d',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        // The app shell and textures are precached; the large data snapshot is only
        // fetched when the live CelesTrak request fails, so it is cached at runtime.
        globPatterns: ['**/*.{js,css,html,svg,ico,jpg,png}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/data/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'snapshot' },
          },
        ],
      },
    }),
  ],
  worker: { format: 'es' },
  // three.js lives in its own lazily loaded chunk; it is large by nature.
  build: { chunkSizeWarningLimit: 1100 },
  test: { environment: 'node' },
});
