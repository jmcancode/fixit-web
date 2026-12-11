import { LegalDoc } from '../components/LegalPage.jsx';
import Icon from '../components/Icon.jsx';
import { useCopy } from '../lib/copy.js';

// The account-deletion URL Google Play asks for. The app does the deletion
// itself (DELETE /v1/me); this page explains it and gives a way to ask by email
// for anyone who no longer has the app. Edited in the XTM admin: Plans +
// content > Legal pages > Delete account.
export default function DeleteAccount() {
  const { t, legal, content } = useCopy();
  const doc = legal.deleteAccount;
  const email = content.config.support.email;
  const subject = encodeURIComponent(t(doc.emailSubject));
  const body = encodeURIComponent(t(doc.emailBody));

  return (
    <LegalDoc page="deleteAccount">
      <div className="legal-callout">
        <h2>{t(doc.calloutHeading)}</h2>
        <p>{t(doc.calloutBody)}</p>
        <a className="btn btn--primary btn--square" href={`mailto:${email}?subject=${subject}&body=${body}`}>
          <Icon name="mail" size={16} />
          {t(doc.calloutCta)}
        </a>
      </div>
    </LegalDoc>
  );
}
