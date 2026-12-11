// Every word on the site comes from fixitContent/landing (and /legal for the
// legal pages), edited in the XTM admin's Site copy tab. This fills the
// {tokens} in that copy from live data, so a price, phone number or category
// count is typed once, in its own tab, and can never disagree with itself.
import { useCallback, useMemo } from 'react';
import { useContent } from './content.jsx';
import { YEAR, formatPrice } from './format.js';

/** The values tokens stand for, worked out from the content. */
export function copyVars(content) {
  const { config, plans, checklist } = content;
  const open = plans.tiers.filter((t) => t.available && t.priceMonthly != null);
  const priced = open.length ? open : plans.tiers.filter((t) => t.priceMonthly != null);
  const lowest = priced.length ? Math.min(...priced.map((t) => t.priceMonthly)) : null;
  const categories = checklist.categories || [];
  return {
    brand: config.brandName,
    operator: config.operatedBy,
    phone: config.support.phone,
    email: config.support.email,
    price: lowest != null ? formatPrice(lowest, plans.currency) : '',
    days: config.guaranteeDays != null ? String(config.guaranteeDays) : '',
    categories: String(categories.length),
    categoryNames: categories.map((c) => c.name).join(', '),
    threshold: String(checklist.threshold ?? 3),
    disclaimer: plans.disclaimer || '',
    year: String(YEAR),
  };
}

/** Replace {tokens}. An unknown token is left as typed, so a typo is visible. */
export const fill = (text, vars) =>
  typeof text === 'string'
    ? text.replace(/\{(\w+)\}/g, (match, key) => (vars[key] != null ? vars[key] : match))
    : '';

/**
 * `t(text, extra)` fills a piece of copy; `copy` is fixitContent/landing,
 * `legal` is fixitContent/legal.
 */
export function useCopy() {
  const content = useContent();
  const vars = useMemo(() => copyVars(content), [content]);
  const t = useCallback((text, extra) => fill(text, extra ? { ...vars, ...extra } : vars), [vars]);
  return { t, vars, content, copy: content.landing, legal: content.legal };
}
