import { defineConfig } from 'vite';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['manifest.webmanifest'],
      workbox: {
        // Cache app shell only; never cache video streams
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      manifest: false, // Using public/manifest.webmanifest
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor_react: ['react', 'react-dom', '@tanstack/react-query', 'zustand'],
          vendor_supabase: ['@supabase/supabase-js'],
          vendor_games: ['chess.js', 'boardgame.io'],
          vendor_media: ['hls.js', '@vidstack/react'],
        },
      },
    },
  },
  assetsInclude: ['**/*.svg', '**/*.csv'],
});
