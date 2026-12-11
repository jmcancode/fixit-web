import { Reveal } from '../lib/motion.jsx';
import styles from './Section.module.css';

// A page section with consistent vertical rhythm. tone: 'plain' | 'alt' | 'ink'
export default function Section({ tone = 'plain', narrow = false, children, className = '', id }) {
  return (
    <section id={id} className={`${styles.section} ${styles[tone]} ${className}`.trim()}>
      <div className={`container ${narrow ? styles.narrow : ''}`.trim()}>{children}</div>
    </section>
  );
}

// Section headings reveal on scroll, the same way across the site.
export function SectionHead({ eyebrow, title, lead, as = 'h2' }) {
  const Title = as;
  return (
    <Reveal as="header" className={styles.head}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      {title && <Title className={styles.title}>{title}</Title>}
      {lead && <p className={styles.lead}>{lead}</p>}
    </Reveal>
  );
}
