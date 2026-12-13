import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The build date, for dateModified in the structured data (src/lib/seo.js).
  // Defined here so the client and the server bundle get the same value.
  define: {
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  server: { port: 3000, open: false },
  build: {
    rollupOptions: {
      output: {
        // Same split as the Water Boy site: vendors cache separately from app
        // code, so a copy change doesn't make returning visitors re-download React.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          // Loaded on demand (Firebase on /account, Lenis after mount): left to
          // Rollup so they stay out of the bundle every page preloads.
          if (/node_modules\/(firebase|@firebase|idb|lenis)\//.test(id)) return undefined;
          if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils'))
            return 'motion';
          if (id.includes('react-router')) return 'router';
          if (id.includes('/react-dom/') || id.includes('/react/') || id.includes('scheduler'))
            return 'react';
          return 'vendor';
        },
      },
    },
  },
});
