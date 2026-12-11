import { useState } from 'react';
import { motion } from 'framer-motion';
import Icon from './Icon.jsx';
import { useContent } from '../lib/content.jsx';
import { telHref } from '../lib/format.js';
import { reveal, SPRING } from '../lib/motion.jsx';
import '../styles/faq.css';

// One question. Every answer stays in the DOM (crawlable, and shown by the
// <noscript> rule without JavaScript); closed ones collapse to zero height. The
// height animates on a critically damped spring from wherever it is, so a
// second tap mid-animation reverses it smoothly.
function Item({ item, index, open, onToggle }) {
  const id = `faq-${index}`;
  return (
    <div className={`faq-item ${open ? 'is-open' : ''}`}>
      <h3 className="faq-q">
        <button type="button" aria-expanded={open} aria-controls={`${id}-a`} id={`${id}-q`} onClick={onToggle}>
          <span>{item.q}</span>
          <span className="arrow-dot faq-icon" aria-hidden="true">
            <Icon name="plus" size={16} strokeWidth={1.8} />
          </span>
        </button>
      </h3>
      <motion.div
        id={`${id}-a`}
        role="region"
        aria-labelledby={`${id}-q`}
        aria-hidden={!open}
        className="faq-a"
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={SPRING}
      >
        <p>{item.a}</p>
      </motion.div>
    </div>
  );
}

export default function Faq() {
  const { faq, landing, config } = useContent();
  const copy = landing.faqSection || {};
  const [open, setOpen] = useState(() => new Set([0]));

  const toggle = (i) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <section id="faq" className="faq">
      <div className="container faq-grid">
        <motion.div className="faq-head" {...reveal(0, 30)}>
          <span className="eyebrow">{copy.eyebrow}</span>
          <h2 className="section-title">
            {copy.title} <span className="title-em">{copy.titleEm}</span>
          </h2>
          <p className="faq-lead">{copy.lead}</p>
          <a className="faq-call" href={telHref(config.support.phone)}>
            <span className="faq-call-icon" aria-hidden="true">
              <Icon name="phone" size={16} />
            </span>
            {config.support.phone}
          </a>
        </motion.div>

        <motion.div className="faq-list" {...reveal(0.15)}>
          {faq.items.map((item, i) => (
            <Item key={item.q} item={item} index={i} open={open.has(i)} onToggle={() => toggle(i)} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
