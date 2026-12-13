// llms.txt and llms-full.txt: the site in plain Markdown for AI assistants
// (https://llmstxt.org). Written by scripts/prerender.mjs at build time from
// the same content snapshot as the pages, so a price, visit count or FAQ answer
// can't say one thing here and another on the site.
//
//   /llms.txt       who runs it, the plans with every number, what's covered,
//                   limits, exclusions, rates and the FAQ
//   /llms-full.txt  all of that plus the full plan terms
//
// Build-time only. Plain text, no HTML: assistants quote it as written.
import snapshot from '../content/fallback.json';
import { formatPrice } from './format.js';
import { planVars } from './copy.js';
import { openTiers } from './planSpecs.js';
import { ORIGIN, XTM_ORIGIN, allRoutes, makeT, tierSummary } from './seo.js';

// The admin's light formatting (see components/RichText.jsx) as Markdown:
// **bold** and [text](/path) carry over; page paths become full URLs.
const md = (text) =>
  String(text || '').replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, (_, label, path) => `[${label}](${ORIGIN}${path})`);

const list = (items) => items.filter(Boolean).map((x) => `- ${x}`).join('\n');

function plansBlock(c, t) {
  const currency = c.plans.currency;
  const annualLine = c.landing.plansSection?.annualLine;
  return openTiers(c.plans)
    .map((tier) => {
      const monthly = `${formatPrice(tier.priceMonthly, currency)} a month`;
      const yearly =
        tier.priceAnnual != null && annualLine
          ? ` ${t(annualLine, { annual: formatPrice(tier.priceAnnual, currency) })}`
          : '';
      return `- **${tier.name}**: ${monthly}${yearly}. ${tierSummary(tier, c, t)}`;
    })
    .join('\n');
}

function coveredBlock(c) {
  return (c.checklist.categories || [])
    .map((cat) => `- **${cat.name}**: ${cat.items.map((i) => i.label).join('; ')}`)
    .join('\n');
}

function outsideBlock(c, t) {
  const copy = c.landing.plansSection || {};
  const w = c.plans.outsideWork || {};
  return list([
    w.hourlyRate != null && t(copy.outsideLabor),
    w.partsMarkupPercent != null && t(copy.outsideParts),
    w.afterHoursFee != null && t(copy.outsideAfterHours),
    w.tripFee != null && t(copy.outsideTrip),
    copy.outsideNote && t(copy.outsideNote),
  ]);
}

function faqBlock(c, t) {
  return c.faq.items.map((f) => `### ${t(f.q)}\n\n${md(t(f.a))}`).join('\n\n');
}

// One Terms section as Markdown, with {plans}, {limits} and {notIncluded}
// expanded the way the Terms page expands them.
function termsSection(section, c, t) {
  const legal = c.legal;
  const currency = c.plans.currency;
  const annualLine = c.landing.plansSection?.annualLine;
  const planAnnual = (p) =>
    p.priceAnnual != null && annualLine ? ` ${t(annualLine, { annual: formatPrice(p.priceAnnual, currency) })}` : '';
  const blocks = String(section.body || '')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((raw) => {
      if (raw === '{plans}') {
        return list(
          openTiers(c.plans).map((p) =>
            md(
              t(legal.plansLine, {
                plan: p.name,
                planPrice: formatPrice(p.priceMonthly, currency),
                planAnnual: planAnnual(p),
                planBlurb: p.blurb,
                ...planVars(p),
              }),
            ),
          ),
        );
      }
      if (raw === '{limits}') return list((c.plans.serviceLimits || []).map((x) => `**${x.service}:** ${x.limit}`));
      if (raw === '{notIncluded}') return list(c.plans.notIncluded || []);
      return md(t(raw));
    });
  return `### ${t(section.heading)}\n\n${blocks.join('\n\n')}`;
}

function summary(c) {
  const t = makeT(c);
  const routes = allRoutes(c);
  const home = routes[0];
  const cfg = c.config;
  const how = c.landing.how?.statement;
  // The crew section's first sentence says who runs the plan; the rest of it
  // talks about the photos beside it.
  const crewLead = c.landing.crew?.lead?.split(/(?<=\.)\s+/)[0];
  const limits = list((c.plans.serviceLimits || []).map((x) => `**${x.service}:** ${x.limit}`));
  const included = list((c.plans.includedInEvery || []).map((x) => t(x)));

  return `# ${cfg.brandName}

> ${home.description}

${[how && t(how), crewLead && t(crewLead)].filter(Boolean).join(' ')}

- Operated by: [${cfg.operatedBy}](${XTM_ORIGIN}), a general contractor in San Antonio, Texas
- Service area: San Antonio, Texas
- Phone: ${cfg.support.phone}
- Email: ${cfg.support.email}
- Plans from: ${t('{price}')} a month, billed monthly or yearly
${cfg.guaranteeDays != null ? `- Workmanship guarantee: ${cfg.guaranteeDays} days\n` : ''}- ${t(c.plans.disclaimer || '')}

## Plans

${plansBlock(c, t)}

Every plan includes:

${included}

## What's covered

${coveredBlock(c)}

## Limits per visit

${limits}

## Not included

${list(c.plans.notIncluded || [])}

## Work outside the plan

${outsideBlock(c, t)}

## Questions

${faqBlock(c, t)}

## Pages

${list(routes.map((r) => `[${r.path === '/' ? 'Plans, checklist and FAQ' : r.name}](${r.path === '/' ? `${ORIGIN}/` : `${ORIGIN}${r.path}`}): ${r.description}`))}
- [Full details, including the plan terms](${ORIGIN}/llms-full.txt)
- [${cfg.operatedBy}](${XTM_ORIGIN}): construction, remodeling, roofing and trade work by the same company
`;
}

export function llmsTxt(c = snapshot) {
  return summary(c);
}

export function llmsFullTxt(c = snapshot) {
  const t = makeT(c);
  const terms = c.legal.terms;
  const updated = terms.updated ? `Last updated: ${terms.updated}\n\n` : '';
  return `${summary(c)}
## Plan terms

${updated}${terms.summary ? `${t(terms.summary)}\n\n` : ''}${(terms.sections || []).map((s) => termsSection(s, c, t)).join('\n\n')}
`;
}
