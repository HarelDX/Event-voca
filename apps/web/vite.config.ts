import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      // 'prompt': the app decides when to activate a new version (only when the workstation is idle),
      // so an update never interrupts an open order or payment.
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Event Voca',
        short_name: 'Voca',
        description: 'מערכת הפעלה לאירועים ואירוח',
        lang: 'he',
        dir: 'rtl',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0f1115',
        theme_color: '#0f1115',
        start_url: '/',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: { navigateFallback: '/index.html', navigateFallbackDenylist: [/^\/api/, /^\/rt/] },
    }),
  ],
  server: {
    port: 5173,
    host: true,
    proxy: { '/api': 'http://localhost:8787', '/rt': { target: 'ws://localhost:8787', ws: true } },
  },
});
