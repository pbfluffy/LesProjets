import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { buildInfoDefine } from '../shared/viteBuildInfo.js'

// No PWA yet (handoff backlog #9). Base path follows the repo convention.
export default defineConfig({
  define: buildInfoDefine(),
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/parle/',
})
