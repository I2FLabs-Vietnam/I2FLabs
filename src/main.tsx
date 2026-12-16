import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initI18n, prewarmSecondaryLocale } from './i18n';
import { registerHfoldServiceWorker } from './utils/hfoldClient';
import './index.css';
import { omegaEngine } from './engine/omega';

// Boot Aevum Omega Engine for 0ms Input Precognitive Intent
if (typeof window !== 'undefined') {
  omegaEngine.boot();
}

const container = document.getElementById('root');

if (container) {
  // Parallel-preload active HyperFold locale slice alongside App chunk for zero-flash hydration
  Promise.all([initI18n(), import('./App.tsx')]).then(([, { default: App }]) => {
    createRoot(container).render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    // Warm HyperFold VFS Service Worker & secondary locale strictly after idle
    registerHfoldServiceWorker();

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => prewarmSecondaryLocale(), { timeout: 3000 });
    } else {
      setTimeout(() => prewarmSecondaryLocale(), 1500);
    }
  });
}
