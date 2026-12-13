// Single source of truth for everything that goes in <head>. Same pattern as
// the Water Boy site:
//   1. scripts/prerender.mjs bakes these tags into a static HTML file per route
//      at build time, from the content snapshot, so crawlers never need to run
//      JavaScript.
//   2. components/Seo.jsx keeps <head> correct during client-side navigation,
//      from the live content, so a title edited in the admin shows in the tab
//      right away.
//
// Titles and descriptions are Site copy > Search and sharing. Structured data
// is built from the same content the page shows, so the two can't disagree.
//
// The graph is written for search engines and AI assistants alike (GEO):
//   - XTM Construction is one business with two sites. Its node carries the
//     same @id as on xtm-construction.com, so both sites describe one company.
//   - Fix It San Antonio is a Brand of that company, and the plan is a Service
//     with one Offer per plan and billing period, each stating its visits,
//     response target and discount from the Plans tab.
//   - The FAQ is the visible FAQ, word for word.
import snapshot from '../content/fallback.json';
import { copyVars, fill } from './copy.js';
import { openTiers, specRows } from './planSpecs.js';

export const ORIGIN = 'https://fixitsanantonio.com';

// xtm-construction.com's organisation @id, from xtmcon-web/src/lib/seo.js.
// Keep the two in step: a different string here splits XTM into two companies.
export const XTM_ORIGIN = 'https://xtm-construction.com';

export const IDS = {
  organization: `${XTM_ORIGIN}/#organization`,
  brand: `${ORIGIN}/#brand`,
  service: `${ORIGIN}/#service`,
  website: `${ORIGIN}/#website`,
};

// The share card (public/og-cover.jpg). 1200 x 630 is the size every network
// and AI answer card crops from.
export const OG_IMAGE = {
  url: `${ORIGIN}/og-cover.jpg`,
  width: 1200,
  height: 630,
  type: 'image/jpeg',
};

// Same files the two sites already serve: XTM's 512px mark, and the Home Plan
// app icon for the Fix It brand.
const ORG_LOGO = `${XTM_ORIGIN}/web-app-manifest-512x512.png`;
const BRAND_LOGO = `${ORIGIN}/icons/icon-512.png`;

// The day this build ran. Defined in vite.config.js for both the client and the
// server bundle, so the prerendered page and the live one agree. Content syncs
// from the server at build, so it is also the day the copy was last taken.
// eslint-disable-next-line no-undef
export const BUILD_DATE = typeof __BUILD_DATE__ !== 'undefined' ? __BUILD_DATE__ : undefined;

export const absolute = (path = '/') =>
  path === '/' ? `${ORIGIN}/` : `${ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;

const SAN_ANTONIO = { '@type': 'City', name: 'San Antonio', containedInPlace: { '@type': 'State', name: 'Texas' } };

/** `t(text, extra)` for code outside React: the same token fill as useCopy(). */
export function makeT(c) {
  const vars = copyVars(c);
  return (text, extra) => fill(text, extra ? { ...vars, ...extra } : vars);
}

/** One plan's Schedule A numbers as a sentence: "Seasonal visits a year: 2, up to 2 hr each. ..." */
export function tierSummary(tier, c, t) {
  const copy = c.landing.plansSection || {};
  const specs = specRows(tier, copy, t).map(([label, value]) => `${label}: ${value}.`);
  return [t(tier.blurb), ...specs].filter(Boolean).join(' ');
}

// The social profiles both sites list, from Settings > Links.
const profiles = (c) =>
  ['instagram', 'linkedin', 'youtube'].map((k) => c.config.links?.[k]).filter((u) => /^https:\/\//.test(u || ''));

// --- Entity nodes -----------------------------------------------------------

// XTM Construction, the business behind the plan. Service-area business: crews
// go to the customer, so the address is locality-only and areaServed carries
// the coverage. No invented street address.
function organizationNode(c) {
  return {
    '@type': 'GeneralContractor',
    '@id': IDS.organization,
    name: c.config.operatedBy,
    url: XTM_ORIGIN,
    telephone: `+1-${c.config.support.phone}`,
    email: c.config.support.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'San Antonio',
      addressRegion: 'TX',
      addressCountry: 'US',
    },
    areaServed: SAN_ANTONIO,
    logo: ORG_LOGO,
    sameAs: profiles(c),
    brand: { '@id': IDS.brand },
  };
}

function brandNode(c, t) {
  const hero = c.landing.hero || {};
  const slogan = [hero.titleLine1, hero.titleLine2].filter(Boolean).map((s) => t(s)).join(' ');
  return {
    '@type': 'Brand',
    '@id': IDS.brand,
    name: c.config.brandName,
    url: `${ORIGIN}/`,
    logo: BRAND_LOGO,
    slogan: slogan || undefined,
  };
}

function offersFor(c, t) {
  const brand = c.config.brandName;
  const currency = c.plans.currency.toUpperCase();
  const offer = (tier, period) => {
    const yearly = period === 'year';
    const price = yearly ? tier.priceAnnual : tier.priceMonthly;
    return {
      '@type': 'Offer',
      name: `${brand} ${tier.name}, billed ${yearly ? 'yearly' : 'monthly'}`,
      description: tierSummary(tier, c, t),
      price,
      priceCurrency: currency,
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price,
        priceCurrency: currency,
        unitCode: yearly ? 'ANN' : 'MON',
        unitText: yearly ? 'YEAR' : 'MONTH',
        billingDuration: yearly ? 'P1Y' : 'P1M',
      },
      availability: 'https://schema.org/InStock',
      eligibleRegion: SAN_ANTONIO,
      url: `${ORIGIN}/#plans`,
    };
  };
  return openTiers(c.plans).flatMap((tier) =>
    tier.priceAnnual != null ? [offer(tier, 'month'), offer(tier, 'year')] : [offer(tier, 'month')],
  );
}

function serviceNode(c, t, description) {
  const offers = offersFor(c, t);
  const categories = (c.checklist.categories || []).map((cat) => cat.name);
  return {
    '@type': 'Service',
    '@id': IDS.service,
    name: `${c.config.brandName} home maintenance plan`,
    serviceType: 'Home maintenance plan',
    description,
    url: `${ORIGIN}/`,
    image: OG_IMAGE.url,
    brand: { '@id': IDS.brand },
    provider: { '@id': IDS.organization },
    areaServed: SAN_ANTONIO,
    category: categories.length ? categories : undefined,
    termsOfService: absolute('/terms'),
    hasOfferCatalog: offers.length
      ? { '@type': 'OfferCatalog', name: `${c.config.brandName} plans`, itemListElement: offers }
      : undefined,
  };
}

function websiteNode(c) {
  return {
    '@type': 'WebSite',
    '@id': IDS.website,
    url: `${ORIGIN}/`,
    name: c.config.brandName,
    publisher: { '@id': IDS.organization },
    about: { '@id': IDS.service },
    inLanguage: 'en-US',
  };
}

function webPageNode({ path, title, description, mainEntity }) {
  return {
    '@type': 'WebPage',
    '@id': `${absolute(path)}#webpage`,
    url: absolute(path),
    name: title,
    description,
    isPartOf: { '@id': IDS.website },
    about: { '@id': IDS.service },
    mainEntity: mainEntity ? { '@id': mainEntity } : undefined,
    primaryImageOfPage: { '@type': 'ImageObject', url: OG_IMAGE.url, width: OG_IMAGE.width, height: OG_IMAGE.height },
    dateModified: BUILD_DATE,
    inLanguage: 'en-US',
  };
}

function breadcrumbNode(trail) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: absolute(path),
    })),
  };
}

function faqNode(c, t) {
  return {
    '@type': 'FAQPage',
    '@id': `${ORIGIN}/#faq`,
    mainEntity: c.faq.items.map((f) => ({
      '@type': 'Question',
      name: t(f.q),
      acceptedAnswer: { '@type': 'Answer', text: t(f.a) },
    })),
  };
}

// JSON.stringify drops undefined, so optional fields above vanish cleanly.
const graph = (...nodes) => [{ '@context': 'https://schema.org', '@graph': nodes }];

// --- Routes -----------------------------------------------------------------

const SUBPAGES = [
  ['/privacy', 'privacy'],
  ['/terms', 'terms'],
  ['/delete-account', 'deleteAccount'],
];

export function allRoutes(c = snapshot) {
  const t = makeT(c);
  const seo = c.landing.seo;
  const home = { title: t(seo.home.title), description: t(seo.home.description) };
  const entities = () => [organizationNode(c), brandNode(c, t), serviceNode(c, t, home.description), websiteNode(c)];

  return [
    {
      path: '/',
      priority: 1,
      ...home,
      jsonLd: graph(...entities(), webPageNode({ path: '/', ...home, mainEntity: IDS.service }), faqNode(c, t)),
    },
    ...SUBPAGES.map(([path, key]) => {
      const name = t(seo[key].name);
      const title = t(seo[key].title);
      const description = t(seo[key].description);
      return {
        path,
        name,
        title,
        description,
        jsonLd: graph(
          ...entities(),
          webPageNode({ path, title, description }),
          breadcrumbNode([
            ['Home', '/'],
            [name, path],
          ]),
        ),
      };
    }),
  ];
}

// Real pages that search engines should leave alone: prerendered so they load
// fast, but noindex and kept out of the sitemap.
export const PRIVATE_ROUTES = [['/account', 'account']];

// Full snippets and large image previews, so search and AI answers can quote a
// plan's price and limits instead of cutting them off.
const INDEX_ROBOTS = 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';

export function seoFor(pathname = '/', c = snapshot) {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const routes = allRoutes(c);
  const hidden = PRIVATE_ROUTES.find(([path]) => path === clean);
  if (hidden) {
    return {
      title: fill(c.landing.seo[hidden[1]]?.title || c.config.brandName, copyVars(c)),
      description: routes[0].description,
      robots: 'noindex, nofollow',
      canonical: absolute(clean),
      jsonLd: [],
    };
  }
  const route = routes.find((r) => r.path === clean);
  if (!route) {
    return {
      title: fill(c.landing.seo.notFound.title, copyVars(c)),
      description: routes[0].description,
      robots: 'noindex, follow',
      canonical: absolute(clean),
      jsonLd: [],
    };
  }
  return {
    title: route.title,
    description: route.description,
    robots: INDEX_ROBOTS,
    canonical: absolute(route.path),
    jsonLd: route.jsonLd,
  };
}

export function headTagsFor(pathname, c = snapshot) {
  const s = seoFor(pathname, c);
  const brand = c.config.brandName;
  const imageAlt = `${brand}: home maintenance plans by ${c.config.operatedBy} in San Antonio, Texas`;
  return {
    ...s,
    meta: [
      { name: 'description', content: s.description },
      { name: 'robots', content: s.robots },
      { name: 'author', content: c.config.operatedBy },
      { name: 'geo.region', content: 'US-TX' },
      { name: 'geo.placename', content: 'San Antonio, Texas' },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: brand },
      { property: 'og:title', content: s.title },
      { property: 'og:description', content: s.description },
      { property: 'og:url', content: s.canonical },
      { property: 'og:locale', content: 'en_US' },
      { property: 'og:image', content: OG_IMAGE.url },
      { property: 'og:image:type', content: OG_IMAGE.type },
      { property: 'og:image:width', content: String(OG_IMAGE.width) },
      { property: 'og:image:height', content: String(OG_IMAGE.height) },
      { property: 'og:image:alt', content: imageAlt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: s.title },
      { name: 'twitter:description', content: s.description },
      { name: 'twitter:image', content: OG_IMAGE.url },
      { name: 'twitter:image:alt', content: imageAlt },
    ],
    link: [{ rel: 'canonical', href: s.canonical }],
  };
}
