import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon.jsx';
import { api } from '../../lib/api.js';
import { useCopy } from '../../lib/copy.js';
import { formatPrice } from '../../lib/format.js';
import { SignAgreement } from '../signing/AgreementModal.jsx';

// Sign up on the web: pick an open plan, monthly or yearly, read and sign the
// plan agreement (drawn or typed), then pay on Stripe's Checkout page (card,
// Apple Pay, Google Pay or bank). The server won't open checkout without the
// signature. The member
// comes back to /account and the plan turns on, the same as a sign-up in the
// app. Plans, prices and words come from the admin, live: a plan the owner
// opens or closes while this is on screen appears or drops out of the list.

const priceOf = (tier, interval) => (interval === 'year' ? tier.priceAnnual ?? null : tier.priceMonthly);

export default function JoinPlan({ token, initialPlan, initialInterval, signerName = '' }) {
  const { t, copy, content } = useCopy();
  const a = copy.account;
  const { plans } = content;
  const groupId = useId();

  const open = useMemo(() => plans.tiers.filter((x) => x.available && x.priceMonthly != null), [plans.tiers]);
  const yearly = open.some((x) => x.priceAnnual != null);

  // What they picked, held to what's open now (plans can open or close live).
  const [billing, setBilling] = useState(initialInterval === 'year' ? 'year' : 'month');
  const [picked, setPlan] = useState(initialPlan);
  const interval = yearly ? billing : 'month';
  const plan = open.some((x) => x.id === picked) ? picked : open[0]?.id || null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [signing, setSigning] = useState(false);

  const chosen = open.find((x) => x.id === plan);
  const payable = chosen && priceOf(chosen, interval) != null;

  // First the agreement, then Stripe.
  const pay = () => {
    if (busy || !payable) return;
    setError('');
    setSigning(true);
  };

  // Sign, then go straight to checkout. The dialog stays busy until the page leaves.
  const signAndPay = async (signed) => {
    const tk = await token();
    await api.signAgreement(tk, { plan, interval, ...signed });
    setBusy(true);
    try {
      const { url } = await api.billingCheckout(tk, {
        plan,
        interval,
        returnUrl: `${window.location.origin}/account`,
      });
      window.location.assign(url);
      await new Promise(() => {});
    } catch (err) {
      setBusy(false);
      setSigning(false);
      setError(err.status === 409 && err.message ? err.message : t(a.errGeneric));
    }
  };

  if (!open.length) {
    return (
      <>
        <p className="acct-muted">{t(a.noPlanBody)}</p>
        <Link to="/" state={{ scrollTo: 'plans' }} className="btn btn--primary btn--square">
          {t(a.noPlanCta)}
          <Icon name="arrow" size={16} />
        </Link>
      </>
    );
  }

  return (
    <div className="acct-join">
      <p className="acct-muted">{t(a.noPlanBody)}</p>

      {yearly && (
        <div className="acct-seg" role="radiogroup" aria-label={t(a.choosePlanLabel)}>
          {[
            ['month', a.billMonthly],
            ['year', a.billYearly],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={interval === value}
              className={`acct-seg-btn ${interval === value ? 'is-on' : ''}`}
              onClick={() => setBilling(value)}
            >
              {t(label)}
            </button>
          ))}
        </div>
      )}

      <fieldset className="acct-options">
        <legend className="visually-hidden">{t(a.choosePlanLabel)}</legend>
        {open.map((tier) => {
          const price = priceOf(tier, interval);
          const id = `${groupId}-${tier.id}`;
          return (
            <label key={tier.id} htmlFor={id} className={`acct-option ${plan === tier.id ? 'is-on' : ''} ${price == null ? 'is-off' : ''}`}>
              <input
                id={id}
                type="radio"
                name={`${groupId}-plan`}
                value={tier.id}
                checked={plan === tier.id}
                disabled={price == null}
                onChange={() => setPlan(tier.id)}
              />
              <span className="acct-option-dot" aria-hidden="true" />
              <span className="acct-option-main">
                <span className="acct-option-name">{tier.name}</span>
                <span className="acct-option-blurb">{t(tier.blurb)}</span>
              </span>
              <span className="acct-option-price">
                {price != null ? (
                  <>
                    {formatPrice(price, plans.currency)}
                    <small>{t(interval === 'year' ? a.perYear : a.perMonth)}</small>
                  </>
                ) : (
                  <small>{t(a.billMonthly)}</small>
                )}
              </span>
            </label>
          );
        })}
      </fieldset>

      <button
        type="button"
        className="btn btn--primary btn--square"
        onClick={pay}
        aria-disabled={busy || !payable || undefined}
      >
        {busy && <span className="acct-spinner" aria-hidden="true" />}
        {t(a.payCta)}
        {!busy && <Icon name="arrowUpRight" size={15} />}
      </button>
      <p className="acct-hint">
        {t(a.payNote)} You sign the plan agreement first.
      </p>
      <SignAgreement
        open={signing}
        onClose={() => !busy && setSigning(false)}
        load={async () => api.agreementPreview(await token(), { plan, interval })}
        submit={signAndPay}
        defaultName={signerName}
        submitLabel="Sign and continue to payment"
        lead={chosen ? `${chosen.name}, billed ${interval === 'year' ? 'yearly' : 'monthly'}. Read it, then sign at the bottom.` : ''}
      />
      <Link to="/" state={{ scrollTo: 'plans' }} className="acct-inline-link">
        {t(a.noPlanCta)}
      </Link>
      {error && (
        <p className="acct-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
