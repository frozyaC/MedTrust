import { defineConfig, type Connect } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

function mangoRoute(server: { middlewares: Connect.Server }) {
  server.middlewares.use((req, _res, next) => {
    req.url = req.url?.replace(/^\/mango\/?(?=\?|$)/, '/mango.html')
    next()
  })
}

export default defineConfig({
  plugins: [
    react(), tailwindcss(),
    { name: 'mango-route', configureServer: mangoRoute, configurePreviewServer: mangoRoute },
  ],
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(import.meta.dirname, 'index.html'),
        mango: path.resolve(import.meta.dirname, 'mango-widget.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 5173,
  },
})
