import { Link } from 'react-router-dom';
import LegalPage from '../components/LegalPage.jsx';
import Icon from '../components/Icon.jsx';
import { useContent } from '../lib/content.jsx';
import { telHref } from '../lib/format.js';

export default function NotFound() {
  const { config } = useContent();
  return (
    <LegalPage
      eyebrow="404"
      title="This page needs a fix."
      titleEm="The rest of the site doesn't."
      summary="The link may be old or mistyped. Start from the checklist, or give us a call."
    >
      <div className="legal-actions">
        <Link className="btn btn--primary btn--square" to="/" state={{ scrollTo: 'check' }}>
          Check my home
          <Icon name="arrow" size={14} />
        </Link>
        <a className="btn btn--ghost btn--square" href={telHref(config.support.phone)}>
          <Icon name="phone" size={16} />
          Call {config.support.phone}
        </a>
      </div>
    </LegalPage>
  );
}
