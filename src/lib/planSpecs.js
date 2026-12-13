// A plan's Schedule A numbers as label and value pairs, in the agreement's
// order. Shared by the plan cards (components/Plans.jsx), the structured data
// (lib/seo.js) and llms.txt (lib/llms.js), so all three say the same thing.
//
// A number the owner left blank hides its row; a visit length left blank shows
// the count alone. Emergency text ("Same day") shows instead of the hours.
//
// `copy` is landing.plansSection; `t(text, extra)` fills {tokens}.

const num = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });

export function specRows(tier, copy, t) {
  const visits = (count, hours) =>
    hours != null && copy.visitValue ? t(copy.visitValue, { count: num(count), hours: num(hours) }) : num(count);
  const rows = [
    [copy.maintenanceLabel, tier.maintenanceVisitsPerYear, (n) => visits(n, tier.maintenanceHoursPerVisit)],
    [copy.repairLabel, tier.repairVisitsPerYear, (n) => visits(n, tier.laborHoursPerVisit)],
    [
      copy.emergencyLabel,
      tier.emergencyResponseText || tier.emergencyResponseHours,
      (n) => (tier.emergencyResponseText ? t(tier.emergencyResponseText) : t(copy.emergencyValue, { count: num(n) })),
    ],
    [copy.discountLabel, tier.outsideWorkDiscountPercent, (n) => t(copy.discountValue, { count: num(n) })],
  ];
  return rows.filter(([label, n]) => label && n != null && n !== '').map(([label, n, value]) => [t(label), value(n)]);
}

/** Open plans with a price: the ones a visitor can buy today. */
export const openTiers = (plans) => plans.tiers.filter((t) => t.available && t.priceMonthly != null);
