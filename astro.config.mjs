import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import AstroPWA from '@vite-pwa/astro';

export default defineConfig({
  vite: {
    build: {
      // Astro emits the CSS from the prerender (SSR) build, whose target is "esnext". With it, Vite runs
      // lightningcss without targets and drops -webkit-backdrop-filter, which iOS 17 and earlier need.
      // Same list Vite uses for the client ("baseline-widely-available").
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4']
    },
    plugins: [tailwindcss()]
  },
  integrations: [
    AstroPWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      workbox: {
        globPatterns: ['**/*.{css,js,html,svg,png,ico,txt,woff2}'],
        skipWaiting: true,
        clientsClaim: true
      },
      manifest: {
        name: 'Servicio Social Tracker',
        short_name: 'Servicio',
        description: 'Control de horas de servicio social',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        icons: [
          {
            src: '/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/icon-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      }
    })
  ]
});
