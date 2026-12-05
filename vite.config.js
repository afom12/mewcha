import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    // In development the web app talks to the API server through this proxy (same origin, so cookies just work).
    // API_URL overrides the target when port 8787 is taken, e.g. by another copy of the project.
    proxy: { '/api': { target: process.env.API_URL ?? 'http://localhost:8787', changeOrigin: false } },
  },
})
