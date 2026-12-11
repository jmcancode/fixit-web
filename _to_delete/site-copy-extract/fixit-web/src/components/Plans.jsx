import { motion } from 'framer-motion';
import SectionLink from './SectionLink.jsx';
import Icon from './Icon.jsx';
import { useCopy } from '../lib/copy.js';
import { formatPrice } from '../lib/format.js';
import { reveal } from '../lib/motion.jsx';
import '../styles/plans.css';

// Plan cards in XTM's card language: hairline border, 18px radius, the corner
// glow and the lift on hover. Names, prices, features and availability all
// come from fixitContent/plans.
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

                <ul className="plan-features">
                  {tier.visitsPerYear != null && (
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

                {tier.available ? (
                  <SectionLink hash="#start" className="btn btn--primary btn--block btn--square">
                    {t(copy.chooseCta, { plan: tier.name })}
                    <Icon name="arrow" size={14} />
                  </SectionLink>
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
        </motion.div>

        <p className="plans-fine">{t(plans.disclaimer)}</p>
      </div>
    </section>
  );
}
