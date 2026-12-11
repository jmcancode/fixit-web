import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../Icon.jsx';
import { api } from '../../lib/api.js';
import { useCopy } from '../../lib/copy.js';
import JoinPlan from './JoinPlan.jsx';
import PhoneText from './PhoneText.jsx';

// What a signed-in member sees: their plan, their requests and their details.
// Everything comes from fixit-server with the member's ID token, the same
// endpoints the app uses, so the two always agree.

const PLAN_STATUS = {
  active: 'statusActive',
  trialing: 'statusTrialing',
  past_due: 'statusPastDue',
  unpaid: 'statusPastDue',
  paused: 'statusPaused',
  incomplete: 'statusIncomplete',
  canceled: 'statusCanceled',
  incomplete_expired: 'statusCanceled',
};
const PLAN_TONE = { active: 'good', trialing: 'good', past_due: 'warn', unpaid: 'warn', incomplete: 'warn' };
const PAID = ['active', 'trialing'];

// After Stripe Checkout: confirm the session with the server (it syncs the plan
// from Stripe right then), then check every couple of seconds for half a minute
// before saying it's still going through (a bank payment can take days).
const POLL_MS = 2000;
const POLL_FOR_MS = 30000;

const REQUEST_STATUS = {
  requested: 'statusRequested',
  scheduled: 'statusScheduled',
  on_the_way: 'statusOnTheWay',
  done: 'statusDone',
  canceled: 'statusRequestCanceled',
};

const dateLabel = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
const shortDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : '';

export default function MemberHome({ session }) {
  const { t, copy } = useCopy();
  const a = copy.account;
  const [state, setState] = useState({ status: 'loading', me: null, requests: [] });
  const [params, setParams] = useSearchParams();
  // Read once: ?plan=&interval= from the plan cards, ?checkout=&session_id=
  // from Stripe.
  const [wanted] = useState(() => ({ plan: params.get('plan'), interval: params.get('interval') }));
  const [checkoutId] = useState(() => params.get('session_id'));
  const [arrival, setArrival] = useState(() => {
    const c = params.get('checkout');
    return c === 'success' ? 'waiting' : c === 'canceled' ? 'canceled' : null;
  });

  const token = useCallback(() => session.user.getIdToken(), [session.user]);

  useEffect(() => {
    if ([...params.keys()].length) setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (arrival !== 'waiting') return undefined;
    let stopped = false;
    let timer;
    let confirmed = !checkoutId;
    const started = Date.now();
    const tick = async () => {
      try {
        const tk = await token();
        if (!confirmed) {
          confirmed = true;
          // Safe to repeat; if it fails, the webhook still turns the plan on.
          await api.billingConfirm(tk, { sessionId: checkoutId }).catch(() => null);
        }
        const me = await api.me(tk);
        if (stopped) return;
        setState((s) => ({ ...s, me }));
        if (me.plan && PAID.includes(me.plan.status)) {
          setArrival(null);
          return;
        }
      } catch {
        // keep trying until the time is up
      }
      if (stopped) return;
      if (Date.now() - started > POLL_FOR_MS) setArrival('slow');
      else timer = setTimeout(tick, POLL_MS);
    };
    timer = setTimeout(tick, checkoutId ? 0 : POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [arrival, token, checkoutId]);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: 'loading' }));
    try {
      const tk = await token();
      const [me, requests] = await Promise.all([api.me(tk), api.myRequests(tk)]);
      setState({ status: 'ready', me, requests });
    } catch {
      setState((s) => ({ ...s, status: 'error' }));
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const first = state.me?.firstName || session.user.displayName?.split(' ')[0] || '';

  return (
    <div className="acct-home">
      <div className="acct-home-bar">
        <h1 className="acct-title">{first ? t(a.greeting, { name: first }) : t(a.greetingNoName)}</h1>
        <button type="button" className="btn btn--ghost" onClick={session.signOut}>
          {t(a.signOut)}
        </button>
      </div>

      {state.status === 'error' && (
        <div className="acct-card acct-note-card" role="alert">
          <p className="acct-note">{t(a.loadError)}</p>
          <button type="button" className="btn btn--ghost" onClick={load}>
            {t(a.retry)}
          </button>
        </div>
      )}

      {arrival === 'canceled' && (
        <div className="acct-card acct-note-card acct-arrival" role="status">
          <p className="acct-note">{t(a.checkoutCanceled)}</p>
        </div>
      )}

      {state.status === 'loading' && !state.me && <Skeleton />}

      {state.me && (
        <div className="acct-grid">
          <PlanCard me={state.me} token={token} wanted={wanted} arrival={arrival} />
          <DetailsCard me={state.me} token={token} onSaved={(me) => setState((s) => ({ ...s, me }))} />
          <section className="acct-card acct-requests" aria-labelledby="acct-requests-h">
            <div className="acct-card-head">
              <h3 id="acct-requests-h">{t(a.requestsHeading)}</h3>
            </div>
            {state.requests.length === 0 ? (
              <p className="acct-empty">
                <PhoneText text={a.requestsEmpty} />
              </p>
            ) : (
              <>
                <ul className="acct-req-list">
                  {state.requests.map((r) => (
                    <li key={r.id} className="acct-req">
                      <div className="acct-req-main">
                        <span className="acct-req-title">{r.title}</span>
                        <span className="acct-req-meta">
                          {[r.categoryName, r.room].filter(Boolean).join(' · ')}
                        </span>
                      </div>
                      <div className="acct-req-side">
                        <span className={`acct-pill acct-pill--${r.status}`}>
                          {t(a[REQUEST_STATUS[r.status]] || r.status)}
                        </span>
                        <span className="acct-req-when">
                          {r.status === 'done'
                            ? shortDate(r.completedAt)
                            : r.windowLabel || shortDate(r.scheduledStart || r.createdAt)}
                        </span>
                        {r.techName && r.status !== 'canceled' && (
                          <span className="acct-req-when">{t(a.crewLabel, { name: r.techName })}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="acct-hint">
                  <PhoneText text={a.requestHelp} />
                </p>
              </>
            )}
          </section>
        </div>
      )}

      <Link to="/delete-account" className="acct-delete">
        <Icon name="trash" size={14} />
        {t(a.deleteLink)}
      </Link>
    </div>
  );
}

function PlanCard({ me, token, wanted, arrival }) {
  const { t, copy, content } = useCopy();
  const a = copy.account;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const plan = me.plan;
  // No plan to manage: never had one, it ended, or a sign-up wasn't finished.
  const ended = !plan || ['canceled', 'incomplete', 'incomplete_expired'].includes(plan.status);
  const tier = plan && content.plans.tiers.find((x) => x.id === plan.id);

  const portal = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { url } = await api.billingPortal(await token(), { returnUrl: `${window.location.origin}/account` });
      window.location.assign(url);
    } catch {
      setError(t(a.errGeneric));
      setBusy(false);
    }
  };

  // Just back from paying: the plan is on its way, so no second sign-up form.
  if (ended && (arrival === 'waiting' || arrival === 'slow')) {
    return (
      <section className="acct-card acct-plan acct-arrival" aria-labelledby="acct-plan-h" aria-busy={arrival === 'waiting'}>
        <div className="acct-card-head">
          <h3 id="acct-plan-h">{t(a.planHeading)}</h3>
        </div>
        <p className="acct-note" role="status">
          {arrival === 'waiting' && <span className="acct-spinner" aria-hidden="true" />}
          {t(arrival === 'slow' ? a.checkoutSlow : a.checkoutSuccess)}
        </p>
      </section>
    );
  }

  if (ended) {
    return (
      <section className="acct-card acct-plan" aria-labelledby="acct-plan-h">
        <div className="acct-card-head">
          <h3 id="acct-plan-h">{t(a.planHeading)}</h3>
        </div>
        <p className="acct-plan-name">{t(a.noPlanTitle)}</p>
        <JoinPlan token={token} initialPlan={wanted?.plan} initialInterval={wanted?.interval} />
      </section>
    );
  }

  const when = plan.renewsAt
    ? t(plan.cancelAtPeriodEnd ? a.endsOn : a.renewsOn, { date: dateLabel(plan.renewsAt) })
    : '';

  return (
    <section className="acct-card acct-plan" aria-labelledby="acct-plan-h">
      <div className="acct-card-head">
        <h3 id="acct-plan-h">{t(a.planHeading)}</h3>
        <span className={`acct-pill acct-pill--${PLAN_TONE[plan.status] || 'quiet'}`}>
          {t(a[PLAN_STATUS[plan.status]] || plan.status)}
        </span>
      </div>
      <p className="acct-plan-name">{t(a.planLine, { plan: tier?.name || plan.id || '' })}</p>
      {plan.interval === 'year' && <p className="acct-muted">{t(a.billYearly)}</p>}
      {when && <p className="acct-muted">{when}</p>}
      <button
        type="button"
        className="btn btn--ghost btn--square"
        onClick={portal}
        aria-disabled={busy || undefined}
      >
        {busy && <span className="acct-spinner" aria-hidden="true" />}
        {t(a.manageBilling)}
        {!busy && <Icon name="arrowUpRight" size={15} />}
      </button>
      <p className="acct-hint">{t(a.billingHint)}</p>
      {error && (
        <p className="acct-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function DetailsCard({ me, token, onSaved }) {
  const { t, copy } = useCopy();
  const a = copy.account;
  const [form, setForm] = useState({ firstName: me.firstName || '', lastName: me.lastName || '', phone: me.phone || '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const dirty =
    form.firstName !== (me.firstName || '') || form.lastName !== (me.lastName || '') || form.phone !== (me.phone || '');

  const save = async (e) => {
    e.preventDefault();
    if (busy || !dirty) return;
    setBusy(true);
    setMsg({ kind: '', text: '' });
    try {
      const next = await api.updateMe(await token(), {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim(),
      });
      onSaved(next);
      setMsg({ kind: 'ok', text: t(a.profileSaved) });
    } catch {
      setMsg({ kind: 'err', text: t(a.errGeneric) });
    } finally {
      setBusy(false);
    }
  };

  const set = (key) => (e) => {
    setMsg({ kind: '', text: '' });
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  return (
    <section className="acct-card acct-details" aria-labelledby="acct-details-h">
      <div className="acct-card-head">
        <h3 id="acct-details-h">{t(a.profileHeading)}</h3>
      </div>
      <form className="acct-form" onSubmit={save}>
        <div className="acct-field-pair">
          <label className="acct-field">
            <span>{t(a.profileFirstName)}</span>
            <input type="text" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} />
          </label>
          <label className="acct-field">
            <span>{t(a.profileLastName)}</span>
            <input type="text" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} />
          </label>
        </div>
        <label className="acct-field">
          <span>{t(a.profilePhone)}</span>
          <input type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} />
        </label>
        <div className="acct-field acct-field--static">
          <span>{t(a.profileEmail)}</span>
          <p>{me.email}</p>
        </div>
        <div className="acct-form-foot">
          <button
            type="submit"
            className="btn btn--primary btn--square"
            aria-disabled={busy || !dirty || undefined}
          >
            {busy && <span className="acct-spinner" aria-hidden="true" />}
            {t(a.saveProfile)}
          </button>
          {msg.text && (
            <span className={msg.kind === 'ok' ? 'acct-success' : 'acct-error'} role={msg.kind === 'ok' ? 'status' : 'alert'}>
              {msg.text}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}

export function Skeleton() {
  return (
    <div className="acct-grid" aria-busy="true">
      <div className="acct-card acct-skel" />
      <div className="acct-card acct-skel" />
      <div className="acct-card acct-skel acct-skel--wide" />
    </div>
  );
}
