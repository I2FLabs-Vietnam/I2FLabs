import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const HFOLD_REQ_RE = /^\/i2flabs(?:\.[a-f0-9]+)?\.hfold(?:\?.*)?$/i;
const HFOLD_FILE_RE = /^i2flabs(?:\.[a-f0-9]+)?\.hfold$/i;

function createHfoldRangeMiddleware(baseDir: string) {
  return (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url || !HFOLD_REQ_RE.test(req.url)) return next();
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();

    const cleanName = req.url.split('?')[0].replace(/^\/+/, '');
    let hfoldPath = path.join(baseDir, cleanName);
    if (!fs.existsSync(hfoldPath) && fs.existsSync(baseDir)) {
      const fallback = fs.readdirSync(baseDir).find((f) => HFOLD_FILE_RE.test(f));
      if (fallback) {
        hfoldPath = path.join(baseDir, fallback);
      }
    }
    if (!fs.existsSync(hfoldPath)) return next();

    const buf = fs.readFileSync(hfoldPath);
    const total = buf.length;
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-HyperFold-Container', 'hfold-v1');

    if (req.method === 'HEAD') {
      res.setHeader('Content-Length', String(total));
      res.statusCode = 200;
      res.end();
      return;
    }

    const rangeHeader = req.headers.range;
    if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
      const [rawStart, rawEnd] = rangeHeader.slice(6).split('-');
      const start = rawStart ? Number.parseInt(rawStart, 10) : 0;
      const end = rawEnd ? Math.min(total - 1, Number.parseInt(rawEnd, 10)) : total - 1;
      if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < total) {
        const slice = buf.subarray(start, end + 1);
        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
        res.setHeader('Content-Length', String(slice.length));
        res.end(slice);
        return;
      }
      res.statusCode = 416;
      res.setHeader('Content-Range', `bytes */${total}`);
      res.end();
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Length', String(total));
    res.end(buf);
  };
}

function hyperfoldRangePlugin(): Plugin {
  return {
    name: 'i2flabs-hyperfold-range-middleware',
    configureServer(server) {
      server.middlewares.use(createHfoldRangeMiddleware(path.resolve(__dirname, './public')));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createHfoldRangeMiddleware(path.resolve(__dirname, './dist')));
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), hyperfoldRangePlugin()],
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
