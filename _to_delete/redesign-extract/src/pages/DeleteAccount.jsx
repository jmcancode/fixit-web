import LegalPage from '../components/LegalPage.jsx';
import Icon from '../components/Icon.jsx';
import { useContent } from '../lib/content.jsx';

// The account-deletion URL Google Play asks for. The app does the deletion
// itself (DELETE /v1/me); this page explains it and gives a way to ask by email
// for anyone who no longer has the app.
export default function DeleteAccount() {
  const { config } = useContent();
  const brand = config.brandName;
  const email = config.support.email;
  const subject = encodeURIComponent(`Delete my ${brand} account`);
  const body = encodeURIComponent(
    `Please delete my ${brand} account.\n\nEmail on the account:\nName:\n`,
  );

  return (
    <LegalPage
      eyebrow="Account"
      title="Delete your"
      titleEm="account."
      summary={`You can delete your ${brand} account and its data at any time.`}
    >
      <h2>In the app</h2>
      <ol>
        <li>Open the {brand} app and sign in.</li>
        <li>
          Go to <strong>Account</strong>, then <strong>Delete account</strong>.
        </li>
        <li>Confirm. You are signed out and the account is gone.</li>
      </ol>

      <h2>What gets deleted</h2>
      <ul>
        <li>Your profile: name, email and phone number</li>
        <li>Your home details and access notes</li>
        <li>Every request, its photos, and the crew&apos;s visit reports</li>
        <li>Your login, which you also use on xtm-construction.com</li>
      </ul>
      <p>Deletion is immediate and can&apos;t be undone.</p>

      <div className="legal-callout">
        <h2>No longer have the app?</h2>
        <p>
          Email us from the address on your account and we will delete it for you, then confirm by
          email once it&apos;s done.
        </p>
        <a className="btn btn--primary btn--square" href={`mailto:${email}?subject=${subject}&body=${body}`}>
          <Icon name="mail" size={16} />
          Email {email}
        </a>
      </div>
    </LegalPage>
  );
}
