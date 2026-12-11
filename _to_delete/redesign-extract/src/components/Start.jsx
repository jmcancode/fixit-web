import { motion } from 'framer-motion';
import Icon from './Icon.jsx';
import { useContent } from '../lib/content.jsx';
import { formatPrice, telHref } from '../lib/format.js';
import { reveal } from '../lib/motion.jsx';
import '../styles/start.css';

// The close. XTM's Contact section: the pitch and the details on the left, the
// card to act on at the right. The card's figures come from the plan data.
export default function Start() {
  const { landing, plans, config } = useContent();
  const { closing } = landing;
  const copy = landing.start || {};
  const { phone, email } = config.support;
  const { appStore, playStore } = config.links;

  const open = plans.tiers.filter((t) => t.available && t.priceMonthly != null);
  const from = open.length ? Math.min(...open.map((t) => t.priceMonthly)) : null;

  const rows = [
    from != null && { icon: 'calendar', key: copy.priceRowLabel, val: `${formatPrice(from, plans.currency)} a month` },
    config.guaranteeDays && { icon: 'shield', key: copy.guaranteeRowLabel, val: `${config.guaranteeDays} days` },
    copy.area && { icon: 'pin', key: copy.areaRowLabel, val: copy.area },
  ].filter(Boolean);

  return (
    <section id="start" className="contact">
      <div className="container contact-grid">
        <motion.div className="contact-info" {...reveal()}>
          <span className="eyebrow">{copy.eyebrow}</span>
          <h2 className="contact-title">
            {closing.titleLine1} <br />
            <span className="title-em">{closing.titleLine2}</span>
          </h2>
          <p className="contact-lead">{closing.body}</p>

          <ul className="contact-list">
            <li>
              <span className="contact-list-key">Phone</span>
              <a href={telHref(phone)}>{phone}</a>
            </li>
            <li>
              <span className="contact-list-key">Email</span>
              <a href={`mailto:${email}`}>{email}</a>
            </li>
            <li>
              <span className="contact-list-key">Run by</span>
              <a href={config.links.xtm} target="_blank" rel="noopener">
                {config.operatedBy}
              </a>
            </li>
          </ul>
        </motion.div>

        <motion.div className="contact-form-wrap start-card" {...reveal(0.15)}>
          <span className="cw-eyebrow">{copy.cardEyebrow}</span>
          <h3 className="cw-title">{copy.cardTitle}</h3>
          <p className="cw-sub">{copy.cardBody}</p>

          {rows.length > 0 && (
            <dl className="cw-receipt">
              {rows.map((r) => (
                <div className="cw-receipt-row" key={r.key}>
                  <span className="cw-receipt-icon" aria-hidden="true">
                    <Icon name={r.icon} size={17} strokeWidth={1.8} />
                  </span>
                  <div>
                    <dt className="cw-receipt-key">{r.key}</dt>
                    <dd className="cw-receipt-val">{r.val}</dd>
                  </div>
                </div>
              ))}
            </dl>
          )}

          <div className="start-actions">
            <a href={telHref(phone)} className="btn btn--primary btn--square start-call">
              <Icon name="phone" size={16} />
              Call {phone}
            </a>
            <a href={`mailto:${email}`} className="btn btn--ghost btn--square">
              <Icon name="mail" size={16} />
              Email us
            </a>
          </div>

          {appStore || playStore ? (
            <div className="start-stores">
              {appStore && (
                <a className="btn btn--ghost btn--square" href={appStore}>
                  App Store
                </a>
              )}
              {playStore && (
                <a className="btn btn--ghost btn--square" href={playStore}>
                  Google Play
                </a>
              )}
            </div>
          ) : (
            copy.appSoon && <p className="start-note">{copy.appSoon}</p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
