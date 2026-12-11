import { Link } from 'react-router-dom';
import LegalPage from '../components/LegalPage.jsx';
import { useContent } from '../lib/content.jsx';
import { formatPrice } from '../lib/format.js';

const UPDATED = 'December 9, 2026';

// Plan names, prices, categories, the guarantee window and the disclaimer all
// come from fixitContent, so this page can't drift from what the plans say.
export default function Terms() {
  const { config, plans, checklist } = useContent();
  const brand = config.brandName;
  const xtm = config.operatedBy;
  const open = plans.tiers.filter((t) => t.available && t.priceMonthly != null);

  return (
    <LegalPage
      eyebrow="Legal"
      title="Plan"
      titleEm="terms."
      summary={`How the ${brand} plan works: what it covers, visits, the guarantee and billing.`}
      updated={UPDATED}
    >
      <h2>The plan</h2>
      <p>
        {brand} is a home maintenance plan provided by {xtm}. It covers the small repairs every
        home collects. It is not insurance and it is not a home warranty.
      </p>
      {open.length > 0 && (
        <ul>
          {open.map((t) => (
            <li key={t.id}>
              <strong>{t.name}:</strong> {formatPrice(t.priceMonthly, plans.currency)} a month.{' '}
              {t.blurb}
            </li>
          ))}
        </ul>
      )}

      <h2>What&apos;s covered</h2>
      <p>
        Work in these categories:{' '}
        {checklist.categories.map((c) => c.name).join(', ')}. {plans.disclaimer}
      </p>

      <h2>Requests and visits</h2>
      <p>
        Request a fix in the app or by calling {config.support.phone}. We confirm a visit time
        with you. The crew is insured and licensed where the work requires it.
      </p>

      <h2>Workmanship guarantee</h2>
      <p>
        If something we fixed fails within {config.guaranteeDays} days because of our work, we
        come back and fix it again at no charge.
      </p>

      <h2>Billing</h2>
      <p>
        Plans are billed monthly at the price shown when you sign up. To cancel, contact us at{' '}
        <a href={`mailto:${config.support.email}`}>{config.support.email}</a> or{' '}
        {config.support.phone}.
      </p>

      <h2>Your account</h2>
      <p>
        You can delete your account at any time. See{' '}
        <Link to="/delete-account">Delete your account</Link>. How we handle your information
        is in the <Link to="/privacy">privacy policy</Link>.
      </p>
    </LegalPage>
  );
}
