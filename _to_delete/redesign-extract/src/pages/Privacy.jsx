import { Link } from 'react-router-dom';
import LegalPage from '../components/LegalPage.jsx';
import { useContent } from '../lib/content.jsx';

// Linked from the App Store and Google Play listings. Keep it in step with what
// the app and fixit-server actually collect (see DATA_MODEL.md).
const UPDATED = 'December 9, 2026';

export default function Privacy() {
  const { config } = useContent();
  const brand = config.brandName;
  const xtm = config.operatedBy;
  const email = config.support.email;

  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy"
      titleEm="policy."
      summary={`What the ${brand} app and this website collect, why, and how to delete it.`}
      updated={UPDATED}
    >
      <h2>Who we are</h2>
      <p>
        {brand} is a home maintenance plan run by {xtm}, a general contractor in San Antonio,
        Texas. This policy covers the {brand} app and this website. Questions go to{' '}
        <a href={`mailto:${email}`}>{email}</a>.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Your account:</strong> name, email address and phone number.
        </li>
        <li>
          <strong>Your home:</strong> the service address, access notes (gate codes, pets,
          parking) and any details you add so the crew comes prepared.
        </li>
        <li>
          <strong>Your requests:</strong> what needs fixing, the room, your notes, your
          preferred time window and the photos you attach.
        </li>
        <li>
          <strong>Visit reports:</strong> the crew&apos;s before and after photos, the
          materials used, their notes and the rating you give.
        </li>
        <li>
          <strong>Notifications:</strong> a device token so we can send push notifications,
          and your notification settings.
        </li>
      </ul>
      <p>
        The eligibility checklist on this website runs in your browser. Nothing you check here
        is sent to us.
      </p>

      <h2>How we use it</h2>
      <p>
        To schedule and carry out the work you request, to tell you when a crew is on the way
        and when a job is done, to keep a record of the work on your home, and to answer you
        when you contact us. We do not sell your information or use it for advertising.
      </p>

      <h2>Where it is kept</h2>
      <p>
        Account sign-in, your records and your photos are stored with Google Firebase (Firebase
        Authentication, Cloud Firestore and Cloud Storage). Photos are private and can only be
        opened by you and our crew through short-lived links.
      </p>

      <h2>Your {xtm} login</h2>
      <p>
        {brand} uses the same login as xtm-construction.com. If you have an account there, you
        can sign in to the app with it, and deleting your {brand} account deletes that login
        too.
      </p>

      <h2>Deleting your data</h2>
      <p>
        You can delete your account and everything listed above from the app at any time. See{' '}
        <Link to="/delete-account">Delete your account</Link> for the steps, or email us and we
        will do it for you.
      </p>

      <h2>Children</h2>
      <p>
        {brand} is for homeowners and is not directed at children under 13. We do not knowingly
        collect information from them.
      </p>

      <h2>Changes</h2>
      <p>
        If we change this policy we will update the date above, and tell you in the app if the
        change is significant.
      </p>
    </LegalPage>
  );
}
