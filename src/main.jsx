import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import App from './App.jsx';
import { ContentProvider } from './lib/content.jsx';
import { registerServiceWorker } from './lib/webPush.js';
import './styles/index.css';

const container = document.getElementById('root');

const tree = (
  <React.StrictMode>
    <BrowserRouter>
      {/* reducedMotion="user" honors the visitor's OS "reduce motion" setting
          across every framer-motion animation on the site. */}
      <MotionConfig reducedMotion="user">
        <ContentProvider>
          <App />
        </ContentProvider>
      </MotionConfig>
    </BrowserRouter>
  </React.StrictMode>
);

// Production HTML arrives prerendered (scripts/prerender.mjs), so React attaches
// to the existing markup instead of rebuilding it. In dev there is nothing to
// attach to, so fall back to a normal client render.
if (container.hasChildNodes()) {
  ReactDOM.hydrateRoot(container, tree);
} else {
  ReactDOM.createRoot(container).render(tree);
}

// Offline page, install and web push (public/sw.js). After load, so it never
// competes with the first paint.
if (document.readyState === 'complete') registerServiceWorker();
else window.addEventListener('load', registerServiceWorker, { once: true });
