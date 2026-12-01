import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

// L'app est servie sous https://lepetitperchoir.fr/quizoiseaux/ par le routeur du portail.
export default defineConfig({
  base: '/quizoiseaux/',
  server: { port: 5182, strictPort: true },
  preview: { port: 5182 },
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'prompt',
      manifest: false, // seul le portail est installable
      workbox: {
        navigateFallback: '/quizoiseaux/index.html',
        navigateFallbackAllowlist: [/^\/quizoiseaux\/(index\.html)?$/],
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg}'],
        // Photos et chants : gardés sur le téléphone dès qu'ils ont été vus une fois.
        runtimeCaching: [
          {
            urlPattern: /\/quizoiseaux\/medias\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'quizoiseaux-medias',
              expiration: { maxEntries: 300, maxAgeSeconds: 365 * 24 * 3600 },
              rangeRequests: true,
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});
