import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { buildInfoDefine, appVersion } from '../shared/viteBuildInfo.js'

// Writes dist/version.json = {"v": "<app version>"} (same value as __APP_BUILD__).
// Open copies of the app poll it and update themselves (src/registerPwaUpdate.js).
const versionJson = () => ({
  name: 'parle-version-json',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v: appVersion() }) })
  },
})

// PWA set up like village-77: our own public/manifest.json (it has the
// home-screen shortcuts), a prompt-to-reload service worker, and pages fetched
// network-first so a deploy shows up as soon as the phone is online.
export default defineConfig({
  define: buildInfoDefine(),
  plugins: [
    react(),
    versionJson(),
    VitePWA({
      registerType: 'prompt',
      manifest: false,
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
        // The share picture is only for link previews; don't download it to every phone.
        globIgnores: ['**/og-image.png'],
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'parle-pages',
              expiration: { maxEntries: 10, maxAgeSeconds: 7 * 24 * 60 * 60 },
            },
          },
          {
            // Fonts, so the installed app keeps its look offline.
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'parle-fonts', expiration: { maxEntries: 20, maxAgeSeconds: 365 * 24 * 60 * 60 } },
          },
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  base: process.env.VITE_BASE_PATH || '/parle/',
})
