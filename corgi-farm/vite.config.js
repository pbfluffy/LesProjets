import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { appVersion } from '../shared/viteBuildInfo.js'

// One value for both the bundle stamp (__APP_BUILD__) and version.json, so the running app can tell
// whether the deployed build is newer than itself (src/registerPwaUpdate.js), same as stock-ranges.
const VERSION = appVersion()

const versionJson = {
  name: 'version-json',
  generateBundle() {
    // Kept out of the precache (globIgnores below) and never cached by the service worker, so it always
    // reflects what is deployed right now.
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v: VERSION }) })
  },
}

export default defineConfig({
  define: { __APP_BUILD__: JSON.stringify({ version: VERSION }) },
  base: process.env.VITE_BASE_PATH || '/corgi-farm/',
  plugins: [
    versionJson,
    // Our own public/manifest.json. Updates apply by themselves, like
    // stock-ranges: src/registerPwaUpdate.js polls version.json and reloads
    // with an "Updating…" pill once no sheet is open (the game autosaves).
    VitePWA({
      registerType: 'prompt',
      manifest: false,
      injectRegister: false,
      workbox: {
        // The game is one ~620 KB JS chunk (Three.js); precache it all so the
        // farm opens offline. Default limit is 2 MiB, raised for headroom.
        globPatterns: ['**/*.{js,css,html,png,jpg,webp,svg,ico,webmanifest,json}'],
        globIgnores: ['version.json'],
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
        // The new worker takes over at once, so the auto-update reload is served the new build.
        skipWaiting: true,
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
