// Build-time prerenderer.
//
// Runs after `vite build` and `vite build --ssr`. For every indexable route it
// renders the React tree to HTML in Node, splices that into the built
// index.html template along with the route's own <head>, and writes a real
// static file — dist/services/index.html, dist/service-area/boerne/index.html,
// and so on. It also writes sitemap.xml from the same route list, so the
// sitemap can never drift out of sync with what actually exists.
//
// Why not a headless browser: nothing here needs one. The marketing copy is
// static data in src/lib/, so react-dom/server can render it directly — no new
// dependency, no Chromium download in CI, and a build that takes seconds.
//
// Firebase Hosting (cleanUrls, no trailing slash) serves dist/privacy/index.html
// for /privacy automatically, so no rewrite rules are needed for these paths.

import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const ssrEntry = path.join(root, 'dist-ssr', 'entry-server.js');

const PLACEHOLDER_HEAD = '<!--app-head-->';
const PLACEHOLDER_ROOT = '<div id="root"></div>';

function fail(message) {
  console.error(`\n  prerender: ${message}\n`);
  process.exit(1);
}

if (!existsSync(ssrEntry)) {
  fail(`missing ${path.relative(root, ssrEntry)} — run the SSR build first (npm run build:ssr).`);
}

const { render, headHtmlFor, routeList, ORIGIN, llmsTxt, llmsFullTxt } = await import(
  /* @vite-ignore */ `file://${ssrEntry}`
);

const template = await readFile(path.join(distDir, 'index.html'), 'utf8');

if (!template.includes(PLACEHOLDER_HEAD)) {
  fail(`index.html is missing the ${PLACEHOLDER_HEAD} marker — the per-route <head> cannot be injected.`);
}
if (!template.includes(PLACEHOLDER_ROOT)) {
  fail(`index.html is missing ${PLACEHOLDER_ROOT} — the rendered app cannot be injected.`);
}

const routes = routeList();
const results = [];

for (const route of routes) {
  let appHtml;
  try {
    appHtml = render(route.path);
  } catch (err) {
    fail(`failed rendering ${route.path}\n  ${err.stack || err.message}`);
  }

  // A route that renders to nothing would ship an empty page and quietly undo
  // the whole point of this script, so treat it as a build failure.
  const textLength = appHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;
  if (textLength < 200) {
    fail(
      `${route.path} rendered only ${textLength} characters of text. ` +
        `Something is failing to render on the server.`,
    );
  }

  const html = template
    .replace(PLACEHOLDER_HEAD, headHtmlFor(route.path))
    .replace(PLACEHOLDER_ROOT, `<div id="root">${appHtml}</div>`);

  const outDir =
    route.path === '/' ? distDir : path.join(distDir, ...route.path.split('/').filter(Boolean));
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, 'index.html'), html, 'utf8');

  results.push({ path: route.path, bytes: html.length, text: textLength });
}

// --- 404 ---------------------------------------------------------------------
// Firebase Hosting serves dist/404.html for unmatched paths with a real 404 status, which
// is what stops every mistyped URL from returning 200 with the app shell.
const notFoundHtml = template
  .replace(PLACEHOLDER_HEAD, headHtmlFor('/__not-found__'))
  .replace(PLACEHOLDER_ROOT, `<div id="root">${render('/__not-found__')}</div>`);
await writeFile(path.join(distDir, '404.html'), notFoundHtml, 'utf8');

// --- sitemap -----------------------------------------------------------------
// Generated from the same route list the pages came from. `lastmod` uses the
// build date, which is honest for a site whose copy ships with the build.
const today = new Date().toISOString().slice(0, 10);
const indexable = routes.filter((r) => r.indexable !== false);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable
  .map(
    (r) => `  <url>
    <loc>${ORIGIN}${r.path === '/' ? '/' : r.path}</loc>
    <lastmod>${today}</lastmod>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
await writeFile(path.join(distDir, 'sitemap.xml'), sitemap, 'utf8');

// --- llms.txt ----------------------------------------------------------------
// The site in plain Markdown for AI assistants, from the same content snapshot
// as the pages (src/lib/llms.js). A file that came out short means content is
// missing, so it fails the build the same way an empty page does.
const llms = llmsTxt();
const llmsFull = llmsFullTxt();
for (const [name, text, min] of [
  ['llms.txt', llms, 2000],
  ['llms-full.txt', llmsFull, 6000],
]) {
  if (text.length < min) fail(`${name} came out at ${text.length} characters. Is the content snapshot complete?`);
  // An unknown {token} is a typo in the admin copy. The page shows it too, so
  // flag it here rather than stop the deploy.
  const typo = text.match(/\{\w+\}/);
  if (typo) console.warn(`\n  note: ${name} has an unfilled ${typo[0]}. Check that token in the admin copy.`);
  await writeFile(path.join(distDir, name), text, 'utf8');
}

// The SSR bundle is a build artifact, not something to deploy.
await rm(path.join(root, 'dist-ssr'), { recursive: true, force: true });

const thin = results.filter((r) => r.text < 900);
console.log(`\n  prerendered ${results.length} routes + 404.html`);
console.log(`  sitemap.xml written with ${indexable.length} urls`);
console.log(`  llms.txt (${llms.length} chars) and llms-full.txt (${llmsFull.length} chars) written\n`);
for (const r of results) {
  console.log(`    ${r.path.padEnd(38)} ${String(r.text).padStart(6)} chars of text`);
}
if (thin.length) {
  console.log(
    `\n  note: ${thin.length} route(s) under 900 characters of text — thin pages rank poorly:`,
  );
  for (const r of thin) console.log(`    ${r.path} (${r.text})`);
}
console.log('');
