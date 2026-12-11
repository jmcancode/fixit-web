// Everything the page says comes from fixit-server (GET /v1/content): the
// checklist, plans and prices, FAQ, every line of site copy (landing), the
// legal pages (legal), phone number, announcement.
//
// First paint (and the prerendered HTML) uses src/content/fallback.json, the
// snapshot `npm run build` takes from the API. After mount the live content
// replaces it, so an edit in Firestore shows without a redeploy. The fetch runs
// once per page load and is shared by every consumer.
//
// Then the page stays live: it listens to GET /v1/content/stream, so when the
// owner publishes (opens or closes a plan, changes a price, edits copy), every
// open tab updates in place. The stream closes while the tab is hidden and
// comes back, with a fresh fetch, when the tab does.
import { createContext, useContext, useEffect, useState } from 'react';
import fallback from '../content/fallback.json';
import { api } from './api.js';

const ContentContext = createContext(fallback);

let live = null;
let inflight = null;
let fetchedAt = 0;
// Keys the stream delivered while a fetch was in flight: newer than its answer.
const streamed = new Map();
const listeners = new Set();

// After a reconnect or a hidden spell, refetch if the last fetch is older than
// this (a normal page load opens the stream well inside it).
const STALE_MS = 3000;
// The server turned the stream away (busy): try again after this.
const REFUSED_RETRY_MS = 30000;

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

// One key replaced, over the snapshot's version of it.
const withKey = (all, key, value) => ({ ...all, [key]: merge(fallback[key], value) });

function publish(next) {
  live = next;
  for (const fn of listeners) fn(next);
}

function fetchLive({ fresh = false } = {}) {
  if (live && !fresh) return Promise.resolve(live);
  if (!inflight) {
    streamed.clear();
    fetchedAt = Date.now();
    inflight = api
      .getContent(fresh ? { cache: 'no-cache' } : {})
      .then(({ content }) => {
        let next = merge(fallback, content);
        for (const [key, value] of streamed) next = withKey(next, key, value);
        publish(next);
        return next;
      })
      .catch(() => live || fallback) // keep what's showing; the page still works
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

function applyChange(key, value) {
  if (inflight) streamed.set(key, value);
  publish(withKey(live || fallback, key, value));
}

// Listen for publishes while the tab is visible. Returns a stop function.
function watchLive() {
  const url = api.contentStreamUrl();
  if (!url || typeof window === 'undefined' || typeof EventSource === 'undefined') return () => {};
  let source = null;
  let retry = null;

  const disconnect = () => {
    clearTimeout(retry);
    source?.close();
    source = null;
  };
  const connect = () => {
    if (source || document.hidden) return;
    source = new EventSource(url);
    source.addEventListener('open', () => {
      // Back after a drop or a hidden spell: fetch whatever changed meanwhile.
      if (Date.now() - fetchedAt > STALE_MS) fetchLive({ fresh: true });
    });
    source.addEventListener('content', (e) => {
      try {
        const { key, content } = JSON.parse(e.data);
        if (key && content) applyChange(key, content);
      } catch {
        // a garbled event; the next reconnect refetches everything
      }
    });
    source.addEventListener('error', () => {
      // The browser reconnects by itself, unless the server refused the stream.
      if (source?.readyState === EventSource.CLOSED) {
        disconnect();
        retry = setTimeout(connect, REFUSED_RETRY_MS);
      }
    });
  };
  const onVisibility = () => (document.hidden ? disconnect() : connect());

  document.addEventListener('visibilitychange', onVisibility);
  connect();
  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    disconnect();
  };
}

export function ContentProvider({ children }) {
  // Always start from the snapshot so hydration matches the prerendered HTML.
  const [content, setContent] = useState(fallback);

  useEffect(() => {
    let cancelled = false;
    listeners.add(setContent);
    fetchLive().then((c) => !cancelled && setContent(c));
    const stop = watchLive();
    return () => {
      cancelled = true;
      listeners.delete(setContent);
      stop();
    };
  }, []);

  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>;
}

export const useContent = () => useContext(ContentContext);
