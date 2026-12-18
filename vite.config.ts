import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt', // a new version waits until the person chooses to reload
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'daywise.',
        short_name: 'daywise.',
        description: 'Your days, thoughtfully planned.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        // A manifest holds one colour. Light is the default; index.html gives dark-mode browsers #120E10.
        theme_color: '#F5F2F0',
        background_color: '#F5F2F0',
        categories: ['productivity', 'education'],
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        // The app shell and its code are kept on the device, so the app opens without a connection.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/auth\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // The Sentient font files and their stylesheet. Personal data from Supabase is never cached.
            urlPattern: ({ url }) => url.origin === 'https://api.fontshare.com' || url.origin === 'https://cdn.fontshare.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'fonts', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
  resolve: { tsconfigPaths: true }, // "@/..." comes from tsconfig.json
})
