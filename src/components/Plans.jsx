import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { useCopy } from '../lib/copy.js';
import { formatPrice } from '../lib/format.js';
import { reveal, SPRING } from '../lib/motion.jsx';
import '../styles/plans.css';

const num = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });

// Schedule A numbers on a plan card, in the agreement's order. A number the
// owner left blank hides its row; a visit length left blank shows the count
// alone. Emergency text ("Same day") shows instead of the hours.
function specRows(tier, copy, t) {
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

// Plan cards in XTM's card language: hairline border, 18px radius, the corner
// glow and the lift on hover. Names, prices, the Schedule A numbers, limits,
// exclusions and rates all come from fixitContent/plans.
export default function Plans() {
  const { t, copy: all, content } = useCopy();
  const { plans } = content;
  const copy = all.plansSection;

  return (
    <section id="plans" className="plans">
      <div className="container">
        <motion.div className="section-head" {...reveal(0, 30)}>
          <span className="eyebrow">{t(copy.eyebrow)}</span>
          <h2 className="section-title">
            {t(copy.title)} {copy.titleEm && <span className="title-em">{t(copy.titleEm)}</span>}
          </h2>
        </motion.div>

        <ul className="plans-grid">
          {plans.tiers.map((tier, i) => {
            const priced = tier.priceMonthly != null;
            const specs = specRows(tier, copy, t);
            // Older content has only a total; show it until the numbers exist.
            const legacyVisits =
              tier.maintenanceVisitsPerYear == null && tier.repairVisitsPerYear == null && tier.visitsPerYear != null;
            return (
              <motion.li
                key={tier.id}
                className={`plan-card ${tier.available ? 'is-open' : ''}`}
                {...reveal(i * 0.1)}
              >
                <div className="plan-top">
                  <span className="plan-num">{String(i + 1).padStart(2, '0')}</span>
                  {tier.available && <span className="plan-badge">{t(copy.openBadge)}</span>}
                </div>

                <div className="plan-head">
                  <h3 className="plan-name">{tier.name}</h3>
                  <p className="plan-blurb">{t(tier.blurb)}</p>
                </div>

                <div className="plan-pricing">
                  <p className="plan-price">
                    {priced ? (
                      <>
                        <span className="plan-amount">{formatPrice(tier.priceMonthly, plans.currency)}</span>
                        <span className="plan-unit">{t(copy.perMonth)}</span>
                      </>
                    ) : (
                      <span className="plan-soon">{t(copy.soonLabel)}</span>
                    )}
                  </p>
                  {priced && tier.priceAnnual != null && copy.annualLine && (
                    <p className="plan-annual">
                      {t(copy.annualLine, { annual: formatPrice(tier.priceAnnual, plans.currency) })}
                    </p>
                  )}
                </div>

                {specs.length > 0 && (
                  <dl className="plan-specs">
                    {specs.map(([label, value]) => (
                      <div key={label} className="plan-spec">
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                <ul className="plan-features">
                  {legacyVisits && (
                    <li>
                      <Icon name="check" size={16} strokeWidth={2.4} />
                      {t(copy.visitsLine, { count: String(tier.visitsPerYear) })}
                    </li>
                  )}
                  {tier.features.map((f) => (
                    <li key={f}>
                      <Icon name="check" size={16} strokeWidth={2.4} />
                      {t(f)}
                    </li>
                  ))}
                </ul>

                {tier.available && priced ? (
                  <Link to={`/account?plan=${tier.id}`} className="btn btn--primary btn--block btn--square">
                    {t(copy.chooseCta, { plan: tier.name })}
                    <Icon name="arrow" size={14} />
                  </Link>
                ) : (
                  <span className="btn btn--ghost btn--block btn--square" aria-disabled="true">
                    {t(copy.closedLabel)}
                  </span>
                )}
              </motion.li>
            );
          })}
        </ul>

        <motion.div className="plans-included" {...reveal(0, 20)}>
          <h3 className="plans-included-label">{t(copy.includedLabel)}</h3>
          <div className="plans-included-body">
          <ul>
            {plans.includedInEvery.map((p) => (
              <li key={p}>
                <span className="plans-included-icon" aria-hidden="true">
                  <Icon name="check" size={13} strokeWidth={3} />
                </span>
                {t(p)}
              </li>
            ))}
          </ul>
          {copy.visitsNote && <p className="plans-visits-note">{t(copy.visitsNote)}</p>}
          </div>
        </motion.div>

        <PlanDetails plans={plans} copy={copy} t={t} />

        <p className="plans-fine">{t(plans.disclaimer)}</p>
      </div>
    </section>
  );
}

// Limits per visit, exclusions and outside-work rates behind one button: the
// cards stay quick to compare, and the fine detail is one tap away. Like the
// FAQ, the panel stays in the DOM (crawlable) and collapses to zero height.
function PlanDetails({ plans, copy, t }) {
  const [open, setOpen] = useState(false);
  const limits = plans.serviceLimits || [];
  const excluded = plans.notIncluded || [];
  const w = plans.outsideWork || {};
  const rates = [
    [w.hourlyRate, copy.outsideLabor],
    [w.partsMarkupPercent, copy.outsideParts],
    [w.afterHoursFee, copy.outsideAfterHours],
    [w.tripFee, copy.outsideTrip],
  ]
    .filter(([n, line]) => n != null && line)
    .map(([, line]) => t(line));

  if (!limits.length && !excluded.length && !rates.length) return null;

  return (
    <motion.div className={`plans-details ${open ? 'is-open' : ''}`} {...reveal(0, 20)}>
      <button
        type="button"
        className="plans-details-toggle"
        aria-expanded={open}
        aria-controls="plan-details"
        onClick={() => setOpen((o) => !o)}
      >
        <span>{t(copy.detailsToggle)}</span>
        <span className="arrow-dot plans-details-icon" aria-hidden="true">
          <Icon name="plus" size={16} strokeWidth={1.8} />
        </span>
      </button>

      <motion.div
        id="plan-details"
        role="region"
        aria-hidden={!open}
        className="plans-details-panel"
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={SPRING}
      >
        <div className="plans-details-grid">
          {limits.length > 0 && (
            <div className="plans-details-col">
              <h3 className="plans-details-label">{t(copy.limitsLabel)}</h3>
              <dl className="plans-limits">
                {limits.map((x) => (
                  <div key={x.id}>
                    <dt>{x.service}</dt>
                    <dd>{x.limit}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {excluded.length > 0 && (
            <div className="plans-details-col">
              <h3 className="plans-details-label">{t(copy.notIncludedLabel)}</h3>
              <ul className="plans-excluded">
                {excluded.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}

          {rates.length > 0 && (
            <div className="plans-details-col">
              <h3 className="plans-details-label">{t(copy.outsideLabel)}</h3>
              <ul className="plans-rates">
                {rates.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {copy.outsideNote && <p className="plans-rates-note">{t(copy.outsideNote)}</p>}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
