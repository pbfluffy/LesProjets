import { defineConfig } from 'vite'
import { buildInfoDefine } from '../shared/viteBuildInfo.js'

export default defineConfig({
  define: buildInfoDefine(),
  base: process.env.VITE_BASE_PATH || '/corgi-farm/',
  build: {
    // Three.js alone is ~600 KB minified; one chunk is fine for a game that
    // needs all of it before the first frame anyway.
    chunkSizeWarningLimit: 1200,
  },
})
