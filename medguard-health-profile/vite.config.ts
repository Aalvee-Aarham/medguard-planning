import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/profile/',
  resolve: {
    alias: {
      '@medguard/shared': path.resolve(import.meta.dirname, '../packages/shared/src'),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'MedGuard Health Profile',
        short_name: 'MedGuard',
        description: 'One health record for you and your family.',
        theme_color: '#1D5FBF',
        background_color: '#F5F8FC',
        display: 'standalone',
        start_url: '/profile/',
        scope: '/profile/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/profile/index.html',
        runtimeCaching: [
          {
            // anatomy model (~6 MB): not precached; cached on first view of Home, then works offline
            urlPattern: /\/models\/.*\.glb$/,
            handler: 'CacheFirst',
            options: { cacheName: 'anatomy-models', expiration: { maxEntries: 4 } },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
  build: {
    // three.js (~560 kB raw, 140 kB gzip) is lazy-loaded by the Welcome screen only
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three'
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) return 'charts'
        },
      },
    },
  },
})
