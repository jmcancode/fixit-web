import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { EASE } from '../lib/motion.jsx';
import '../styles/legal.css';

// The shell XTM's legal pages use (xtmcon-web/src/styles/legal.css): a back
// link, eyebrow, title with an accent half, summary and date, then the body.
// The head is above the fold, so it renders visible; the body fades up.
export default function LegalPage({ eyebrow, title, titleEm, summary, updated, children }) {
  return (
    <section className="legal">
      <div className="container legal-inner">
        <header className="legal-head">
          <Link to="/" className="legal-back">
            <Icon name="arrowLeft" size={14} />
            Home Plan
          </Link>
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="legal-title">
            {title} {titleEm && <span className="title-em">{titleEm}</span>}
          </h1>
          {summary && <p className="legal-summary">{summary}</p>}
          {updated && (
            <p className="legal-dates">
              Last updated <strong>{updated}</strong>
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
