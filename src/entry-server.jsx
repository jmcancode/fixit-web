import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { MotionConfig } from 'framer-motion';
import App from './App.jsx';
import { ContentProvider } from './lib/content.jsx';
import './styles/index.css';

// Server entry, used only by `npm run build` via scripts/prerender.mjs.
// Mirrors main.jsx apart from the router, so the markup the browser hydrates
// matches the markup that was shipped. Content comes from the build-time
// snapshot (src/content/fallback.json).

export function render(url) {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <MotionConfig reducedMotion="user">
          <ContentProvider>
            <App />
          </ContentProvider>
        </MotionConfig>
      </StaticRouter>
    </StrictMode>,
  );
}

// Re-exported so the prerender script can reach the route registry through the
// bundle (src/lib/seo.js reads JSON that only Vite resolves).
export { headHtmlFor, routeList } from './lib/renderHead.js';
export { ORIGIN } from './lib/seo.js';
export { llmsTxt, llmsFullTxt } from './lib/llms.js';
