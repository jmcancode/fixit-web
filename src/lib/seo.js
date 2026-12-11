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
import snapshot from '../content/fallback.json';
import { copyVars, fill } from './copy.js';

export const ORIGIN = 'https://fixitsanantonio.com';

export const IDS = {
  business: `${ORIGIN}/#business`,
  website: `${ORIGIN}/#website`,
};

export const absolute = (path = '/') =>
  path === '/' ? `${ORIGIN}/` : `${ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;

// --- Entity nodes -----------------------------------------------------------

// XTM Construction, the business behind the plan. Service-area business: crews
// go to the customer, so the address is locality-only and areaServed carries
// the coverage. No invented street address.
function businessNode(c) {
  const brand = c.config.brandName;
  const currency = c.plans.currency.toUpperCase();
  const offers = c.plans.tiers
    .filter((t) => t.available && t.priceMonthly != null)
    .map((t) => ({
      '@type': 'Offer',
      name: `${brand} ${t.name}`,
      description: t.blurb,
      price: t.priceMonthly,
      priceCurrency: currency,
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: t.priceMonthly,
        priceCurrency: currency,
        unitText: 'MONTH',
      },
      url: `${ORIGIN}/#plans`,
    }));

  return {
    '@type': ['HomeAndConstructionBusiness', 'LocalBusiness'],
    '@id': IDS.business,
    name: c.config.operatedBy,
    alternateName: brand,
    url: c.config.links.xtm,
    telephone: `+1-${c.config.support.phone}`,
    email: c.config.support.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'San Antonio',
      addressRegion: 'TX',
      addressCountry: 'US',
    },
    areaServed: { '@type': 'City', name: 'San Antonio', containedInPlace: 'Texas' },
    hasOfferCatalog: offers.length
      ? { '@type': 'OfferCatalog', name: `${brand} plans`, itemListElement: offers }
      : undefined,
  };
}

function websiteNode(c) {
  return {
    '@type': 'WebSite',
    '@id': IDS.website,
    url: `${ORIGIN}/`,
    name: c.config.brandName,
    publisher: { '@id': IDS.business },
    inLanguage: 'en-US',
  };
}

function webPageNode({ path, title, description }) {
  return {
    '@type': 'WebPage',
    '@id': `${absolute(path)}#webpage`,
    url: absolute(path),
    name: title,
    description,
    isPartOf: { '@id': IDS.website },
    about: { '@id': IDS.business },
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

const graph = (...nodes) => [{ '@context': 'https://schema.org', '@graph': nodes }];

// --- Routes -----------------------------------------------------------------

const SUBPAGES = [
  ['/privacy', 'privacy'],
  ['/terms', 'terms'],
  ['/delete-account', 'deleteAccount'],
];

export function allRoutes(c = snapshot) {
  const vars = copyVars(c);
  const t = (s) => fill(s, vars);
  const seo = c.landing.seo;
  const home = { title: t(seo.home.title), description: t(seo.home.description) };

  return [
    {
      path: '/',
      priority: 1,
      ...home,
      jsonLd: graph(
        businessNode(c),
        websiteNode(c),
        webPageNode({ path: '/', ...home }),
        faqNode(c, t),
      ),
    },
    ...SUBPAGES.map(([path, key]) => {
      const name = t(seo[key].name);
      const title = t(seo[key].title);
      const description = t(seo[key].description);
      return {
        path,
        title,
        description,
        jsonLd: graph(
          businessNode(c),
          websiteNode(c),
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
    robots: 'index, follow, max-image-preview:large',
    canonical: absolute(route.path),
    jsonLd: route.jsonLd,
  };
}

export function headTagsFor(pathname, c = snapshot) {
  const s = seoFor(pathname, c);
  const brand = c.config.brandName;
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
      { name: 'twitter:card', content: 'summary' },
      { name: 'twitter:title', content: s.title },
      { name: 'twitter:description', content: s.description },
    ],
    link: [{ rel: 'canonical', href: s.canonical }],
  };
}
