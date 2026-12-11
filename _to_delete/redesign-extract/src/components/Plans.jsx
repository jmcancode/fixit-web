import { motion } from 'framer-motion';
import SectionLink from './SectionLink.jsx';
import Icon from './Icon.jsx';
import { useContent } from '../lib/content.jsx';
import { formatPrice } from '../lib/format.js';
import { reveal } from '../lib/motion.jsx';
import '../styles/plans.css';

// Plan cards in XTM's card language: hairline border, 18px radius, the corner
// glow and the lift on hover. Names, prices, features and availability all
// come from fixitContent/plans.
export default function Plans() {
  const { plans, landing } = useContent();
  const copy = landing.plansSection || {};

  return (
    <section id="plans" className="plans">
      <div className="container">
        <motion.div className="section-head" {...reveal(0, 30)}>
          <span className="eyebrow">{copy.eyebrow}</span>
          <h2 className="section-title">
            {copy.title} <span className="title-em">{copy.titleEm}</span>
          </h2>
        </motion.div>

        <ul className="plans-grid">
          {plans.tiers.map((t, i) => {
            const priced = t.priceMonthly != null;
            return (
              <motion.li
                key={t.id}
                className={`plan-card ${t.available ? 'is-open' : ''}`}
                {...reveal(i * 0.1)}
              >
                <div className="plan-top">
                  <span className="plan-num">{String(i + 1).padStart(2, '0')}</span>
                  {t.available && <span className="plan-badge">{copy.openBadge}</span>}
                </div>

                <div className="plan-head">
                  <h3 className="plan-name">{t.name}</h3>
                  <p className="plan-blurb">{t.blurb}</p>
                </div>

                <p className="plan-price">
                  {priced ? (
                    <>
                      <span className="plan-amount">{formatPrice(t.priceMonthly, plans.currency)}</span>
                      <span className="plan-unit">/ month</span>
                    </>
                  ) : (
                    <span className="plan-soon">{copy.soonLabel}</span>
                  )}
                </p>

                <ul className="plan-features">
                  {t.visitsPerYear != null && (
                    <li>
                      <Icon name="check" size={16} strokeWidth={2.4} />
                      {t.visitsPerYear} service visits a year
                    </li>
                  )}
                  {t.features.map((f) => (
                    <li key={f}>
                      <Icon name="check" size={16} strokeWidth={2.4} />
                      {f}
                    </li>
                  ))}
                </ul>

                {t.available ? (
                  <SectionLink hash="#start" className="btn btn--primary btn--block btn--square">
                    {copy.chooseLabel} {t.name}
                    <Icon name="arrow" size={14} />
                  </SectionLink>
                ) : (
                  <span className="btn btn--ghost btn--block btn--square" aria-disabled="true">
                    {copy.closedLabel}
                  </span>
                )}
              </motion.li>
            );
          })}
        </ul>

        <motion.div className="plans-included" {...reveal(0, 20)}>
          <h3 className="plans-included-label">{copy.includedLabel}</h3>
          <ul>
            {plans.includedInEvery.map((p) => (
              <li key={p}>
                <span className="plans-included-icon" aria-hidden="true">
                  <Icon name="check" size={13} strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </motion.div>

        <p className="plans-fine">{plans.disclaimer}</p>
      </div>
    </section>
  );
}
