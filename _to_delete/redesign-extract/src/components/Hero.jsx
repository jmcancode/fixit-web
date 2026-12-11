import { Fragment, useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import Checklist from './Checklist.jsx';
import { useContent } from '../lib/content.jsx';
import { formatPrice } from '../lib/format.js';
import '../styles/Hero.css';

// Photo: Annie Gray on Unsplash (unsplash.com/photos/WEWTGkPUVT0), Unsplash
// License. The same file xtm-construction.com keeps in its src/assets, resized
// and converted to WebP here.
import heroImg from '../assets/hero/hero.webp';
import heroImgSm from '../assets/hero/hero-1100.webp';

// xtm-construction.com's hero, same layers and same scroll choreography: the
// photo sinks and fades, the headline lifts away faster than the subtitle, and
// the card trails on a spring. The checklist sits where XTM's quote card does.
//
// The entrance (eyebrow, word-by-word headline, card) is CSS keyframes, not
// framer-motion, so it plays from the prerendered HTML on first paint. The
// scroll-linked transforms live on wrapper elements so the two never fight over
// the same `transform`.
export default function Hero() {
  const ref = useRef(null);
  const { landing, plans, checklist, config } = useContent();
  const { hero, heroMeta = {} } = landing;

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '35%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.08, 1.22]);
  const bgOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.35]);
  const titleY = useTransform(scrollYProgress, [0, 1], ['0%', '-30%']);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const subY = useTransform(scrollYProgress, [0, 1], ['0%', '-15%']);
  const formY = useSpring(useTransform(scrollYProgress, [0, 1], ['0%', '-8%']), {
    stiffness: 80,
    damping: 20,
    mass: 0.4,
  });

  const words = (hero.titleLine1 || '').split(' ').filter(Boolean);

  // Figures come from the plan data, so they can never disagree with it.
  const open = plans.tiers.filter((t) => t.available && t.priceMonthly != null);
  const from = open.length ? Math.min(...open.map((t) => t.priceMonthly)) : null;
  const stats = [
    from != null && { value: `${formatPrice(from, plans.currency)}/mo`, label: heroMeta.priceLabel },
    { value: String(checklist.categories.length), label: heroMeta.categoriesLabel },
    config.guaranteeDays && { value: `${config.guaranteeDays} days`, label: heroMeta.guaranteeLabel },
  ].filter((s) => s && s.label);

  const delay = (s) => ({ '--d': `${s}s` });

  return (
    <section id="home" ref={ref} className="hero theme-dark">
      <motion.div className="hero-bg" style={{ y: bgY, scale: bgScale, opacity: bgOpacity }}>
        <img
          src={heroImg}
          srcSet={`${heroImgSm} 1100w, ${heroImg} 2000w`}
          sizes="100vw"
          alt=""
          width="2000"
          height="1333"
          fetchpriority="high"
          decoding="async"
        />
        <div className="hero-bg-grade" />
      </motion.div>

      <div className="hero-grid container">
        <motion.div className="hero-copy" style={{ y: titleY, opacity: titleOpacity }}>
          <span className="eyebrow hero-in hero-in--up" style={delay(0.2)}>
            {hero.eyebrow}
          </span>

          {/* Each word is masked and rises on its own, but the spaces between
              them are real text nodes, so the heading reads as one sentence to
              search engines and screen readers. */}
          <h1 className="hero-title">
            {words.map((w, i) => (
              <Fragment key={`${w}-${i}`}>
                <span className="hero-word">
                  <span className="hero-word-in" style={delay(0.3 + i * 0.08)}>
                    {w}
                  </span>
                </span>{' '}
              </Fragment>
            ))}
            {hero.titleLine2 && (
              <>
                <br />
                <span className="hero-word hero-word--accent">
                  <span className="hero-word-in" style={delay(0.3 + words.length * 0.08 + 0.06)}>
                    {hero.titleLine2}
                  </span>
                </span>
              </>
            )}
          </h1>

          <motion.div style={{ y: subY }}>
            <p className="hero-sub hero-in hero-in--up" style={delay(0.8)}>
              {hero.subtitle}
            </p>
          </motion.div>

          {stats.length > 0 && (
            <dl className="hero-meta hero-in" style={delay(1)}>
              {stats.map((s) => (
                <div className="hero-meta-item" key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </motion.div>

        <motion.div className="hero-form-wrap" style={{ y: formY }}>
          <div className="hero-in hero-in--card" style={delay(0.5)}>
            <div className="hero-form-card theme-follow" id="check">
              <div className="hero-form-dots" aria-hidden="true">
                <span /> <span /> <span />
              </div>
              <Checklist />
            </div>
          </div>
        </motion.div>
      </div>

      <div className="hero-scroll hero-in" style={delay(1.4)} aria-hidden="true">
        <span>{heroMeta.scrollLabel || 'Scroll'}</span>
        <div className="hero-scroll-line" />
      </div>
    </section>
  );
}
