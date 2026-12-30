import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // En local, l'API admin tourne via scripts/admin-dev.mjs ; en ligne, c'est la Pages Function.
  server: process.env.ADMIN_API ? { proxy: { '/api': { target: process.env.ADMIN_API, changeOrigin: false } } } : undefined,
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        offrePetitFormat: resolve(import.meta.dirname, 'offre-petit-format/index.html'),
        commencer: resolve(import.meta.dirname, 'commencer/index.html'),
        admin: resolve(import.meta.dirname, 'admin/index.html'),
      },
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-motion': ['framer-motion'],
        },
      },
    },
  },
})
