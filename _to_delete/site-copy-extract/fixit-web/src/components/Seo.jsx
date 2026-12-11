import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { headTagsFor } from '../lib/seo.js';
import { useContent } from '../lib/content.jsx';

// Keeps <head> correct as the visitor navigates.
//
// Every route is prerendered with its own <head> (see scripts/prerender.mjs), so
// a crawler gets the right tags without running any JavaScript. This component
// covers the other half: once React takes over, client-side navigation has to
// update the title, description, canonical and JSON-LD, or the tab and the
// share preview stay stuck on whatever page was loaded first.
//
// No dependency needed for this — react-helmet would add a package to solve
// nine lines of DOM work. Every tag it manages carries data-seo="1" (the
// prerenderer emits the same attribute), so this can clear the previous route's
// tags without touching the static ones in index.html.

const MANAGED = 'data-seo';

function clearManaged() {
  document.head.querySelectorAll(`[${MANAGED}]`).forEach((el) => el.remove());
}

function addTag(tag, attrs) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.setAttribute(MANAGED, '1');
  document.head.appendChild(el);
  return el;
}

export default function Seo() {
  const { pathname } = useLocation();
  // Live content, so a title edited in the admin shows without a rebuild.
  const content = useContent();

  useEffect(() => {
    const head = headTagsFor(pathname, content);

    document.title = head.title;
    clearManaged();

    for (const m of head.meta) addTag('meta', m);
    for (const l of head.link) addTag('link', l);

    for (const block of head.jsonLd) {
      const script = addTag('script', { type: 'application/ld+json' });
      script.textContent = JSON.stringify(block);
    }
  }, [pathname, content]);

  return null;
}
