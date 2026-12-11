import { headTagsFor, allRoutes, PRIVATE_ROUTES } from './seo.js';

// Turns the route metadata into the literal <head> markup that gets baked into
// each prerendered HTML file. Build-time only — the browser never runs this.

const ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeAttr = (v) => String(v).replace(/[&<>"']/g, (c) => ESCAPE[c]);

// Inside a <script> element the parser looks for the literal characters "</",
// so a stray "</" in the data would end the script early. Escaping "<" as <
// is valid JSON and valid JavaScript, and keeps the block intact.
const escapeJson = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

export function headHtmlFor(pathname) {
  const head = headTagsFor(pathname);
  const lines = [`<title>${escapeAttr(head.title)}</title>`];

  for (const m of head.meta) {
    const key = m.name ? 'name' : 'property';
    const val = m.name || m.property;
    lines.push(
      `<meta ${key}="${escapeAttr(val)}" content="${escapeAttr(m.content)}" data-seo="1" />`,
    );
  }

  for (const l of head.link) {
    lines.push(`<link rel="${escapeAttr(l.rel)}" href="${escapeAttr(l.href)}" data-seo="1" />`);
  }

  for (const block of head.jsonLd) {
    lines.push(
      `<script type="application/ld+json" data-seo="1">${escapeJson(block)}</script>`,
    );
  }

  return lines.join('\n    ');
}

// Path list for the prerenderer and the sitemap generator.
// `indexable: false` pages are prerendered but left out of the sitemap.
export function routeList() {
  return [
    ...allRoutes().map((r) => ({
      path: r.path,
      priority: r.priority ?? 0.6,
      changefreq: r.changefreq || 'monthly',
      indexable: true,
    })),
    ...PRIVATE_ROUTES.map(([path]) => ({ path, indexable: false })),
  ];
}
