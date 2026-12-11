import { Link } from 'react-router-dom';
import LegalPage from '../components/LegalPage.jsx';
import Icon from '../components/Icon.jsx';
import { useCopy } from '../lib/copy.js';
import { telHref } from '../lib/format.js';

// Copy is Site copy > Page not found. The first button reuses the header's
// main button and opens the checklist.
export default function NotFound() {
  const { t, copy, content } = useCopy();
  const nf = copy.notFound;
  return (
    <LegalPage eyebrow={t(nf.eyebrow)} title={t(nf.title)} titleEm={t(nf.titleEm)} summary={t(nf.summary)}>
      <div className="legal-actions">
        <Link className="btn btn--primary btn--square" to="/" state={{ scrollTo: 'check' }}>
          {t(copy.hero.primaryCta)}
          <Icon name="arrow" size={14} />
        </Link>
        <a className="btn btn--ghost btn--square" href={telHref(content.config.support.phone)}>
          <Icon name="phone" size={16} />
          {t(nf.callCta)}
        </a>
      </div>
    </LegalPage>
  );
}
