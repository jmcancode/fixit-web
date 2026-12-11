import { motion } from 'framer-motion';
import Icon from './Icon.jsx';
import { useCopy } from '../lib/copy.js';
import { telHref } from '../lib/format.js';
import { reveal } from '../lib/motion.jsx';
import '../styles/start.css';

// The close. XTM's Contact section: the pitch and the details on the left, the
// card to act on at the right. Copy is Site copy > Get started; the figures in
// the card fill from the plan data.
export default function Start() {
  const { t, copy, content, vars } = useCopy();
  const { closing, start } = copy;
  const { config } = content;
  const { phone, email } = config.support;
  const { appStore, playStore } = config.links;

  const rows = [
    vars.price && { icon: 'calendar', key: t(start.priceRowLabel), val: t(start.priceRowValue) },
    vars.days && { icon: 'shield', key: t(start.guaranteeRowLabel), val: t(start.guaranteeRowValue) },
    start.area && { icon: 'pin', key: t(start.areaRowLabel), val: t(start.area) },
  ].filter(Boolean);

  return (
    <section id="start" className="contact">
      <div className="container contact-grid">
        <motion.div className="contact-info" {...reveal()}>
          <span className="eyebrow">{t(start.eyebrow)}</span>
          <h2 className="contact-title">
            {t(closing.titleLine1)}
            {closing.titleLine2 && (
              <>
                <br />
                <span className="title-em">{t(closing.titleLine2)}</span>
              </>
            )}
          </h2>
          <p className="contact-lead">{t(closing.body)}</p>

          <ul className="contact-list">
            <li>
              <span className="contact-list-key">{t(start.phoneLabel)}</span>
              <a href={telHref(phone)}>{phone}</a>
            </li>
            <li>
              <span className="contact-list-key">{t(start.emailLabel)}</span>
              <a href={`mailto:${email}`}>{email}</a>
            </li>
            <li>
              <span className="contact-list-key">{t(start.operatorLabel)}</span>
              <a href={config.links.xtm} target="_blank" rel="noopener">
                {config.operatedBy}
              </a>
            </li>
          </ul>
        </motion.div>

        <motion.div className="contact-form-wrap start-card" {...reveal(0.15)}>
          <span className="cw-eyebrow">{t(start.cardEyebrow)}</span>
          <h3 className="cw-title">{t(start.cardTitle)}</h3>
          <p className="cw-sub">{t(start.cardBody)}</p>

          {rows.length > 0 && (
            <dl className="cw-receipt">
              {rows.map((r) => (
                <div className="cw-receipt-row" key={r.icon}>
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
              {t(start.callCta)}
            </a>
            <a href={`mailto:${email}`} className="btn btn--ghost btn--square">
              <Icon name="mail" size={16} />
              {t(start.emailCta)}
            </a>
          </div>

          {appStore || playStore ? (
            <div className="start-stores">
              {appStore && (
                <a className="btn btn--ghost btn--square" href={appStore}>
                  {t(start.appStoreCta)}
                </a>
              )}
              {playStore && (
                <a className="btn btn--ghost btn--square" href={playStore}>
                  {t(start.playStoreCta)}
                </a>
              )}
            </div>
          ) : (
            start.appSoon && <p className="start-note">{t(start.appSoon)}</p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
