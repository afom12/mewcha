import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    // In development the web app talks to the API server through this proxy (same origin, so cookies just work).
    proxy: { '/api': { target: 'http://localhost:8787', changeOrigin: false } },
  },
})
