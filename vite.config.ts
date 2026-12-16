import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { hfoldSitePackerPlugin } from './scripts/hfoldPacker.mjs';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), hfoldSitePackerPlugin(__dirname)],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  esbuild: {
    drop: mode === 'production' ? ['console', 'debugger'] : [],
    legalComments: 'none',
  },
  build: {
    target: 'es2022',
    minify: 'esbuild',
    cssMinify: true,
    chunkSizeWarningLimit: 550,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-i18n': ['i18next', 'react-i18next', 'i18next-browser-languagedetector'],
          'vendor-three': ['three'],
          'vendor-motion': ['framer-motion'],
          'vendor-scroll': ['gsap', '@gsap/react', '@studio-freight/lenis'],
        },
      },
    },
  },
}));
