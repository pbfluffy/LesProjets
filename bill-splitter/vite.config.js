import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { buildInfoDefine } from '../shared/viteBuildInfo.js'

export default defineConfig({
  define: buildInfoDefine(),
  plugins: [
    react(),
    VitePWA({
      // Feature #63 + #80 — offline shell; the app updates itself when nobody is using it.
      // Precaches build output so the app boots offline after first visit;
      // manifest.json in public/ is left untouched (manifest: false).
      // #80: registerType 'prompt' (was 'autoUpdate') so a new deploy does NOT
      // reload the moment it lands. src/registerPwaUpdate.js polls for a new SW
      // and applies it once the app is idle, so a refresh can't fire mid-edit
      // and interrupt an in-progress bill. injectRegister: false because we register
      // manually there. clientsClaim keeps first-install control on the very
      // first load; the waiting SW activates only when registerPwaUpdate.js says so
      // (updateSW posts SKIP_WAITING). cleanupOutdatedCaches prevents orphan
      // precache piles.
      registerType: 'prompt',
      manifest: false,
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'bill-splitter-pages',
              expiration: { maxEntries: 10, maxAgeSeconds: 7 * 24 * 60 * 60 },
            },
          },
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  base: process.env.VITE_BASE_PATH || '/bill-splitter/',
})
