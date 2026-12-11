import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Icon from './Icon.jsx';
import { PICK_CATEGORY } from './Checklist.jsx';
import { useCopy } from '../lib/copy.js';
import { reveal } from '../lib/motion.jsx';
import { scrollToSection } from '../lib/scroll.js';
import '../styles/covered.css';

// useLayoutEffect warns during prerendering; this runs the same in the browser.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// xtm-construction.com's services strip: the section pins and the cards travel
// sideways as you scroll down. One card per checklist category. Tapping a card
// opens that category in the hero checklist.
export default function Covered() {
  const ref = useRef(null);
  const trackRef = useRef(null);
  const { t, copy: all, content } = useCopy();
  const { checklist } = content;
  const copy = all.covered;
  const categories = checklist.categories || [];
  const [shift, setShift] = useState(0);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  });

  // Measure how far the track overflows and travel exactly that far, so the
  // owner can add or remove categories without touching this.
  useIsoLayoutEffect(() => {
    const measure = () => {
      const el = trackRef.current;
      if (!el) return;
      const pinned = window.matchMedia(
        '(min-width: 701px) and (prefers-reduced-motion: no-preference)',
      ).matches;
      const overflow = el.scrollWidth - window.innerWidth;
      setShift(pinned ? Math.max(0, overflow + 24) : 0);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [categories.length]);

  const x = useTransform(scrollYProgress, [0, 1], [0, -shift]);

  // Scroll runway for the pinned section: one screen plus the travel.
  const [runway, setRunway] = useState(null);
  useEffect(() => {
    const vh = window.innerHeight || 900;
    setRunway(`${Math.round(100 + (shift / vh) * 100)}vh`);
  }, [shift]);

  const open = (id) => {
    window.dispatchEvent(new CustomEvent(PICK_CATEGORY, { detail: id }));
    scrollToSection('check');
  };

  return (
    <section
      id="covered"
      ref={ref}
      className="services"
      style={runway ? { '--services-scroll': runway } : undefined}
    >
      <div className="services-sticky">
        <motion.div className="container services-head" {...reveal(0, 30)}>
          <span className="eyebrow">{t(copy.eyebrow)}</span>
          <h2 className="services-title">
            {t(copy.title)} {copy.titleEm && <span className="title-em">{t(copy.titleEm)}</span>}
          </h2>
        </motion.div>

        <motion.ul ref={trackRef} className="services-track" style={{ x }}>
          {categories.map((c, i) => (
            <motion.li
              key={c.id}
              className="service-card"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, delay: i * 0.05 }}
              data-reveal=""
            >
              {/* Whole-card control, kept as a sibling overlay so the heading
                  stays a heading and nothing interactive is nested. */}
              <button
                type="button"
                className="service-card-link"
                onClick={() => open(c.id)}
                aria-label={`${t(copy.cardCta)}: ${c.name}`}
              />
              <div className="service-top">
                <span className="service-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="service-icon" aria-hidden="true">
                  <Icon name={c.icon} size={20} strokeWidth={1.8} />
                </span>
              </div>
              <div className="service-body">
                <h3 className="service-title">{c.name}</h3>
                <ul className="service-list">
                  {c.items.map((item) => (
                    <li key={item.id}>{item.label}</li>
                  ))}
                </ul>
              </div>
              <div className="service-foot" aria-hidden="true">
                <span className="service-cta">{t(copy.cardCta)}</span>
                <span className="arrow-dot service-arrow">
                  <Icon name="arrowUpRight" size={18} strokeWidth={1.6} />
                </span>
              </div>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
