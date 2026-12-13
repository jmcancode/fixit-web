import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { planVars, useCopy } from '../lib/copy.js';
import { formatPrice } from '../lib/format.js';

// The small set of formatting the legal pages' text understands, so the owner
// can write them in the admin without HTML:
//
//   blank line          new paragraph
//   - item / 1. item    bulleted or numbered list (every line of the block)
//   **words**           bold
//   [text](/path)       link: a page path, https://, mailto: or tel:
//   {plans}             on its own line: the open plans with their prices
//   {limits}            on its own line: the limits per visit (Plans tab)
//   {notIncluded}       on its own line: what the plan doesn't cover
//
// Anything else is plain text. Nothing here renders raw HTML.

const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;

function Inline({ text }) {
  return text.split(INLINE).map((part, i) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const [, label, href] = link;
      if (href.startsWith('/')) return <Link key={i} to={href}>{label}</Link>;
      if (/^(https:|mailto:|tel:)/.test(href)) return <a key={i} href={href}>{label}</a>;
      return <Fragment key={i}>{label}</Fragment>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

const BULLET = /^\s*[-*]\s+/;
const NUMBER = /^\s*\d+[.)]\s+/;

export default function RichText({ text }) {
  const { t, copy, content, legal } = useCopy();
  const { plans } = content;
  // The plans card's yearly price line, so the Terms state the same prices:
  // " or $900 a year, paid up front", blank for a plan without one.
  const annualLine = copy?.plansSection?.annualLine;
  const planAnnual = (p) =>
    p.priceAnnual != null && annualLine ? ` ${t(annualLine, { annual: formatPrice(p.priceAnnual, plans.currency) })}` : '';
  const blocks = (text || '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

  return blocks.map((raw, i) => {
    if (raw === '{plans}') {
      const open = plans.tiers.filter((p) => p.available && p.priceMonthly != null);
      if (!open.length) return null;
      return (
        <ul key={i}>
          {open.map((p) => (
            <li key={p.id}>
              <Inline
                text={t(legal.plansLine, {
                  plan: p.name,
                  planPrice: formatPrice(p.priceMonthly, plans.currency),
                  planAnnual: planAnnual(p),
                  planBlurb: p.blurb,
                  ...planVars(p),
                })}
              />
            </li>
          ))}
        </ul>
      );
    }

    if (raw === '{limits}') {
      const limits = plans.serviceLimits || [];
      if (!limits.length) return null;
      return (
        <ul key={i}>
          {limits.map((x) => (
            <li key={x.id}>
              <strong>{x.service}:</strong> {x.limit}
            </li>
          ))}
        </ul>
      );
    }

    if (raw === '{notIncluded}') {
      const items = plans.notIncluded || [];
      if (!items.length) return null;
      return (
        <ul key={i}>
          {items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      );
    }

    const lines = t(raw).split('\n');
    if (lines.every((l) => BULLET.test(l))) {
      return (
        <ul key={i}>
          {lines.map((l, j) => (
            <li key={j}>
              <Inline text={l.replace(BULLET, '')} />
            </li>
          ))}
        </ul>
      );
    }
    if (lines.every((l) => NUMBER.test(l))) {
      return (
        <ol key={i}>
          {lines.map((l, j) => (
            <li key={j}>
              <Inline text={l.replace(NUMBER, '')} />
            </li>
          ))}
        </ol>
      );
    }
    return (
      <p key={i}>
        {lines.map((l, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            <Inline text={l} />
          </Fragment>
        ))}
      </p>
    );
  });
}
