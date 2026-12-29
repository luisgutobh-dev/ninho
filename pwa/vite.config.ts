import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Service worker próprio (ADR 0009).
      strategies: 'injectManifest',
      srcDir: 'sw',
      filename: 'sw.ts',
      injectRegister: 'script-defer',
      manifest: {
        name: 'Ninho',
        short_name: 'Ninho',
        lang: 'pt-BR',
        display: 'standalone',
        start_url: '/',
        theme_color: '#2F6B4F',
        background_color: '#FAF6F0',
        icons: [{ src: '/icone.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
  test: {
    name: 'pwa',
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
