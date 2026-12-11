import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useContent } from '../lib/content.jsx';
import { reveal } from '../lib/motion.jsx';
import '../styles/about.css';

// One word of the statement. Its opacity follows the section's scroll
// progress, so the sentence lights up as it is read (XTM's About section).
// The space sits outside the inline-block, or line layout strips it.
function Word({ progress, index, total, children }) {
  const start = index / total;
  const end = start + 1 / total;
  const opacity = useTransform(progress, [start, end], [0.18, 1]);
  return (
    <>
      <motion.span className="about-word" style={{ opacity }}>
        {children}
      </motion.span>{' '}
    </>
  );
}

// xtm-construction.com's About section: a statement that fills in word by word
// as you scroll, over a ruled row of figures. Here the figures are the three
// steps.
export default function HowItWorks() {
  const ref = useRef(null);
  const { landing } = useContent();
  const how = landing.how || {};
  const steps = landing.steps || [];

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.85', 'start 0.15'],
  });

  const words = (how.statement || '').split(' ').filter(Boolean);

  return (
    <section id="how" ref={ref} className="about">
      <div className="container about-inner">
        <motion.h2 className="eyebrow about-eyebrow" {...reveal(0, 20)}>
          {how.eyebrow}
        </motion.h2>

        <p className="about-headline">
          {words.map((w, i) => (
            <Word key={`${w}-${i}`} progress={scrollYProgress} index={i} total={words.length}>
              {w}
            </Word>
          ))}
        </p>

        <ol className="about-stats">
          {steps.map((s, i) => (
            <motion.li className="about-stat" key={s.title} {...reveal(i * 0.12)}>
              <span className="about-stat-num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="about-stat-title">{s.title}</h3>
              <p className="about-stat-body">{s.body}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
