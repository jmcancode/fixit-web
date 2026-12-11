import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import RichText from './RichText.jsx';
import { useCopy } from '../lib/copy.js';
import { EASE } from '../lib/motion.jsx';
import '../styles/legal.css';

// The shell XTM's legal pages use (xtmcon-web/src/styles/legal.css): a back
// link, eyebrow, title with an accent half, summary and date, then the body.
// The head is above the fold, so it renders visible; the body fades up.
export default function LegalPage({ eyebrow, title, titleEm, summary, updated, children }) {
  const { t, legal } = useCopy();
  return (
    <section className="legal">
      <div className="container legal-inner">
        <header className="legal-head">
          <Link to="/" className="legal-back">
            <Icon name="arrowLeft" size={14} />
            {t(legal.backLabel)}
          </Link>
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1 className="legal-title">
            {title} {titleEm && <span className="title-em">{titleEm}</span>}
          </h1>
          {summary && <p className="legal-summary">{summary}</p>}
          {updated && (
            <p className="legal-dates">
              {t(legal.updatedLabel)} <strong>{updated}</strong>
            </p>
          )}
        </header>

        <motion.div
          className="legal-body"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
          data-reveal=""
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}

/** A legal page built entirely from fixitContent/legal[page]. */
export function LegalDoc({ page, children }) {
  const { t, legal } = useCopy();
  const doc = legal[page];
  return (
    <LegalPage
      eyebrow={t(doc.eyebrow)}
      title={t(doc.title)}
      titleEm={t(doc.titleEm)}
      summary={t(doc.summary)}
      updated={doc.updated ? t(doc.updated) : null}
    >
      {doc.sections.map((s, i) => (
        <section className="legal-section" key={`${s.heading}-${i}`}>
          <h2>{t(s.heading)}</h2>
          <RichText text={s.body} />
        </section>
      ))}
      {children}
    </LegalPage>
  );
}
