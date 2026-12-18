import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { buildInfoDefine } from '../shared/viteBuildInfo.js'

export default defineConfig({
  define: buildInfoDefine(),
  base: process.env.VITE_BASE_PATH || '/corgi-farm/',
  plugins: [
    // Same setup as village-77/stock-ranges: our own public/manifest.json, a
    // prompt-to-reload update toast (src/registerPwaUpdate.js) instead of a
    // silent reload — reloading mid-day would throw away unsaved play.
    VitePWA({
      registerType: 'prompt',
      manifest: false,
      injectRegister: false,
      workbox: {
        // The game is one ~620 KB JS chunk (Three.js); precache it all so the
        // farm opens offline. Default limit is 2 MiB, raised for headroom.
        globPatterns: ['**/*.{js,css,html,png,jpg,webp,svg,ico,webmanifest,json}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'corgi-farm-pages',
              expiration: { maxEntries: 10, maxAgeSeconds: 7 * 24 * 60 * 60 },
            },
          },
          {
            // Baloo 2 / Noto Sans Thai: without this the HUD falls back to
            // system fonts when offline.
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'corgi-farm-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 365 * 24 * 60 * 60 },
            },
          },
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    // Three.js alone is ~600 KB minified; one chunk is fine for a game that
    // needs all of it before the first frame anyway.
    chunkSizeWarningLimit: 1200,
  },
})
