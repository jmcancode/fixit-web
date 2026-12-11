import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useCopy } from '../lib/copy.js';
import { reveal, EASE } from '../lib/motion.jsx';
import '../styles/gallery.css';

// One photo. It drifts against the scroll inside its frame, alternating
// direction tile to tile, exactly like xtm-construction.com's Work gallery.
function Tile({ item, index, t }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const offset = index % 2 === 0 ? -60 : 60;
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.1, 1, 1.05]);

  return (
    <motion.figure
      ref={ref}
      className={`tile tile--${'abcde'[index % 5]}`}
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.9, ease: EASE }}
      data-reveal=""
    >
      <div className="tile-inner">
        <motion.img
          src={item.image}
          alt={t(item.alt || item.title)}
          width="900"
          height="1200"
          loading="lazy"
          decoding="async"
          style={{ y, scale }}
        />
      </div>
      <figcaption>
        <span className="tile-tag">
          {String(index + 1).padStart(2, '0')} / {t(item.tag)}
        </span>
        <span className="tile-label">{t(item.title)}</span>
      </figcaption>
    </motion.figure>
  );
}

// Who shows up: recent XTM Construction jobs, the crew behind the plan.
// Photos are XTM's own (the same set xtm-construction.com seeds its gallery
// with), served from /public/crew. Captions live in fixitContent/landing.crew.
export default function Crew() {
  const { t, copy, content } = useCopy();
  const { config } = content;
  const crew = copy.crew;
  const items = crew.items || [];
  if (!items.length) return null;

  return (
    <section id="crew" className="gallery">
      <motion.div className="container gallery-head" {...reveal(0, 30)}>
        <span className="eyebrow">{t(crew.eyebrow)}</span>
        <h2 className="gallery-title">
          {t(crew.titleLine1)}
          {crew.titleEm && (
            <>
              <br />
              <span className="title-em">{t(crew.titleEm)}</span>
            </>
          )}
        </h2>
        <p className="gallery-lead">
          {t(crew.lead)}{' '}
          {crew.linkLabel && (
            <a className="text-link" href={config.links.xtm} target="_blank" rel="noopener">
              {t(crew.linkLabel)}
            </a>
          )}
        </p>
      </motion.div>

      <div className="gallery-grid container">
        {items.map((item, i) => (
          <Tile key={`${item.image}-${i}`} item={item} index={i} t={t} />
        ))}
      </div>
    </section>
  );
}
