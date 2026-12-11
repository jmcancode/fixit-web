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
    ...agreementVars(plans),
  };
}

const percent = (n) => `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}%`;
const money = (n, currency) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n);

/**
 * Tokens from Schedule A and the agreement's notice periods (Plans tab), so the
 * Terms page and FAQ never disagree with the plan cards. A token whose value
 * isn't set is left as typed.
 */
export function agreementVars(plans) {
  const out = {};
  const w = plans.outsideWork || {};
  const cur = plans.currency || 'usd';
  if (w.hourlyRate != null) out.hourlyRate = money(w.hourlyRate, cur);
  if (w.partsMarkupPercent != null) out.partsMarkup = percent(w.partsMarkupPercent);
  if (w.tripFee != null) out.tripFee = money(w.tripFee, cur);
  if (w.afterHoursFee != null) out.afterHoursFee = money(w.afterHoursFee, cur);
  for (const [k, v] of Object.entries(plans.agreement || {})) if (v != null) out[k] = String(v);
  return out;
}

/** Hours written out: 1 hour, 1.5 hours. */
export const hours = (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`;

/** One plan's Schedule A numbers as words, for {planLabor} and friends. */
export function planVars(tier) {
  return {
    planMaintenance: tier.maintenanceVisitsPerYear != null ? String(tier.maintenanceVisitsPerYear) : '',
    planMaintenanceLabor: tier.maintenanceHoursPerVisit != null ? hours(tier.maintenanceHoursPerVisit) : '',
    planRepair: tier.repairVisitsPerYear != null ? String(tier.repairVisitsPerYear) : '',
    planLabor: tier.laborHoursPerVisit != null ? hours(tier.laborHoursPerVisit) : '',
    // "Same day" reads as "a same-day emergency response target".
    planEmergency: tier.emergencyResponseText
      ? tier.emergencyResponseText.trim().toLowerCase().replace(/\s+/g, '-')
      : tier.emergencyResponseHours != null
        ? `${tier.emergencyResponseHours}-hour`
        : '',
    planDiscount: tier.outsideWorkDiscountPercent != null ? percent(tier.outsideWorkDiscountPercent) : '',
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
