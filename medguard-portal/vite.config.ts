import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/',
  resolve: {
    alias: {
      '@medguard/shared': path.resolve(import.meta.dirname, '../packages/shared/src'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'medguard-subpath-slash',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const url = req.url?.split('?')[0] ?? ''
          if (url === '/profile' || url === '/ward' || url === '/dashboard' || url === '/admin') {
            res.statusCode = 302
            res.setHeader('Location', `${url}/`)
            res.end()
            return
          }
          next()
        })
      },
    },
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/profile': { target: 'http://127.0.0.1:5174', changeOrigin: true, ws: true },
      '/ward': { target: 'http://127.0.0.1:5175', changeOrigin: true, ws: true },
      '/dashboard': { target: 'http://127.0.0.1:5176', changeOrigin: true, ws: true },
      '/admin': { target: 'http://127.0.0.1:5177', changeOrigin: true, ws: true },
    },
  },
})
