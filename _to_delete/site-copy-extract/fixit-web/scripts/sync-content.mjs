// Snapshots live content from fixit-server into src/content/fallback.json.
//
// Runs first in `npm run build`, so the prerendered HTML already carries the
// current checklist, prices and copy (crawlers and first paint see real
// content). The page still fetches fresh content after it loads, so an edit in
// Firestore shows without a rebuild. If the API can't be reached, the committed
// snapshot is kept and the build carries on.
//
//   npm run sync:content          # uses VITE_API_URL from .env or the shell

import { readFile, writeFile } from 'node:fs/promises';

const api = process.env.VITE_API_URL;
const out = new URL('../src/content/fallback.json', import.meta.url);

if (!api) {
  console.warn('content sync skipped (VITE_API_URL not set); keeping the committed snapshot');
  process.exit(0);
}

try {
  const res = await fetch(`${api}/content`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { content } = await res.json();
  if (!content?.checklist?.categories?.length) throw new Error('response has no checklist');
  // Merge over the committed snapshot at every depth, the same way the page
  // merges live content at runtime (src/lib/content.jsx). A field the site
  // knows about but the deployed server does not serve yet keeps its snapshot
  // value instead of disappearing from the build.
  const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const merge = (base, fresh) => {
    if (fresh === undefined) return base;
    if (!isPlain(base) || !isPlain(fresh)) return fresh;
    const o = { ...base };
    for (const [k, v] of Object.entries(fresh)) o[k] = merge(base[k], v);
    return o;
  };
  const snapshot = JSON.parse(await readFile(out, 'utf8'));
  const merged = merge(snapshot, content);
  await writeFile(out, JSON.stringify(merged, null, 2) + '\n');
  console.log(`content synced from ${api}`);
} catch (err) {
  console.warn(`content sync skipped (${err.message}); keeping the committed snapshot`);
}
