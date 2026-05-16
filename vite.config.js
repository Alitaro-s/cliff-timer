import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['Cliff-Logo.png'],
      manifest: {
        name: 'Cliff Height Timer',
        short_name: 'Cliff Timer',
        description: 'Measure cliff or tall object height using freefall physics.',
        theme_color: '#0495a2',
        background_color: '#1E1E1E',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/Cliff-Logo.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/Cliff-Logo.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,svg,ico,woff2}'],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
})
