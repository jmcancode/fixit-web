// Everything the page says comes from fixit-server (GET /v1/content): the
// checklist, plans and prices, FAQ, every line of site copy (landing), the
// legal pages (legal), phone number, announcement.
//
// First paint (and the prerendered HTML) uses src/content/fallback.json, the
// snapshot `npm run build` takes from the API. After mount the live content
// replaces it, so an edit in Firestore shows without a redeploy. The fetch runs
// once per page load and is shared by every consumer.
import { createContext, useContext, useEffect, useState } from 'react';
import fallback from '../content/fallback.json';
import { api } from './api.js';

const ContentContext = createContext(fallback);

let live = null;
let inflight = null;

// Live content over the snapshot, key by key at every depth, the same rule
// fixit-server uses over its defaults. Lists and plain values come whole from
// the live side.
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export function merge(base, fresh) {
  if (fresh === undefined) return base;
  if (!isPlain(base) || !isPlain(fresh)) return fresh;
  const out = { ...base };
  for (const [k, v] of Object.entries(fresh)) out[k] = merge(base[k], v);
  return out;
}

function fetchLive() {
  if (live) return Promise.resolve(live);
  if (!inflight) {
    inflight = api
      .getContent()
      .then(({ content }) => (live = merge(fallback, content)))
      .catch(() => fallback) // keep the snapshot; the page still works
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function ContentProvider({ children }) {
  // Always start from the snapshot so hydration matches the prerendered HTML.
  const [content, setContent] = useState(fallback);

  useEffect(() => {
    let cancelled = false;
    fetchLive().then((c) => !cancelled && setContent(c));
    return () => {
      cancelled = true;
    };
  }, []);

  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>;
}

export const useContent = () => useContext(ContentContext);
