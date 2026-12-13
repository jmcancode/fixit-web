// Tells search engines which pages changed, right after a deploy, instead of
// waiting for their next crawl. IndexNow (https://www.indexnow.org) is read by
// Bing, whose index also feeds Copilot, and by Yandex, Seznam and Naver.
//
//   npm run indexnow     runs on its own; `npm run deploy` runs it last
//
// The key is the file in public/ named <32 hex characters>.txt, which the site
// serves at its root to prove the domain is ours. The URLs come from
// dist/sitemap.xml, so this only ever submits pages that exist.
//
// Never fails the deploy: a ping that doesn't go through just means the search
// engines find the change on their next crawl.

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'fixitsanantonio.com';

const done = (msg) => {
  console.log(`\n  indexnow: ${msg}\n`);
  process.exit(0);
};

const keyFile = (await readdir(path.join(root, 'public'))).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) done('no key file in public/, skipped.');
const key = keyFile.slice(0, -4);

let sitemap;
try {
  sitemap = await readFile(path.join(root, 'dist', 'sitemap.xml'), 'utf8');
} catch {
  done('no dist/sitemap.xml, skipped. Run it after a build.');
}
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length) done('the sitemap lists no URLs, skipped.');

try {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList }),
  });
  // 200 and 202 both mean accepted; 202 while the key is still being checked.
  if (res.ok) done(`submitted ${urlList.length} URLs (HTTP ${res.status}).`);
  done(`not accepted (HTTP ${res.status}): ${(await res.text()).slice(0, 200)}`);
} catch (err) {
  done(`could not reach api.indexnow.org (${err.message}).`);
}
