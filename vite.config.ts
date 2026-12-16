import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(), 
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      workbox: {
        navigateFallbackDenylist: [/^\/api(?:\/|$)/],
        globPatterns: ['**/*.{js,css,html,ico,webmanifest}', 'favicon.png', 'phase-ii/**/*.{png,svg,jpg,jpeg,webp}'],
        cleanupOutdatedCaches: true,
      },
      devOptions: {
        enabled: false
      },
      manifest: {
        name: 'Farmeasy: A Plant-to-Plate Decision Support System for Agricultural Supply–Demand Matching',
        short_name: 'Farmeasy',
        description: 'Plant-to-Plate Decision Support for Agricultural Supply–Demand Matching',
        theme_color: '#103d32',
        icons: [
          {
            src: 'favicon.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'favicon.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Only the documented public catalogue config can enter the browser bundle.
  envPrefix: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'],
  build: {
    chunkSizeWarningLimit: 1000,
  },
  test: {
    globals: true,
    environment: 'node',
  },
})
