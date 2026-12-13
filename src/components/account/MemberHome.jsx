import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useCopy } from '../../lib/copy.js';
import { countRows, formatDate, mergeRows, nameParts } from '../../lib/accountRows.js';
import JoinPlan from './JoinPlan.jsx';
import PhoneText from './PhoneText.jsx';
import RequestModal from './RequestModal.jsx';
import ThreadModal from './ThreadModal.jsx';
import DeleteDialog from './DeleteDialog.jsx';
import AccountDocuments from './AccountDocuments.jsx';
import PushSettings from './PushSettings.jsx';
import { listenToWorker } from '../../lib/webPush.js';
import { SignAgreement, ViewAgreement } from '../signing/AgreementModal.jsx';
import '../../styles/dash.css';

// What a signed-in member sees. It's the same account and the same business as
// xtm-construction.com/dashboard, so it's built the same way, section for
// section: head, stats, XTM Home Plan, requests (XTM projects and Home Plan
// fixes together), messages, details, delete. Everything comes from
// fixit-server with the member's ID token. A layout change there comes here.

const PLAN_STATUS = {
  active: ['statusActive', 'tone-done'],
  trialing: ['statusTrialing', 'tone-done'],
  past_due: ['statusPastDue', 'tone-review'],
  unpaid: ['statusPastDue', 'tone-review'],
  paused: ['statusPaused', 'tone-muted'],
};
const PAID = ['active', 'trialing'];
const ENDED = ['canceled', 'incomplete', 'incomplete_expired'];

// After Stripe Checkout: confirm the session with the server (it syncs the plan
// from Stripe right then), then check every couple of seconds for half a minute
// before saying it's still going through (a bank payment can take days).
const POLL_MS = 2000;
const POLL_FOR_MS = 30000;

const longDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '';

export default function MemberHome({ session }) {
  const { t, copy } = useCopy();
  const a = copy.account;
  const [state, setState] = useState({ status: 'loading', me: null, fixes: [], projects: [], messages: [], agreement: null });
  const [requestOpen, setRequestOpen] = useState(false);
  const [activeMessage, setActiveMessage] = useState(null);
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

  // Quotes and invoices. Picks up an email verified in another tab first, so
  // ones sent to this email before the account existed show.
  const loadDocuments = useCallback(async () => {
    const u = session.user;
    let force = false;
    if (!u.emailVerified) {
      await u.reload().catch(() => {});
      force = u.emailVerified;
    }
    return api.myDocuments(await u.getIdToken(force));
  }, [session.user]);
  const approveQuote = useCallback(async (id, signed) => api.approveQuote(await token(), id, signed), [token]);
  const declineQuote = useCallback(async (id, reason) => api.declineQuote(await token(), id, reason), [token]);

  // Clear the one-time params, but keep ?message= until its thread is open.
  useEffect(() => {
    const keep = params.get('message');
    if ([...params.keys()].some((k) => k !== 'message')) setParams(keep ? { message: keep } : {}, { replace: true });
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
      // The profile and plan are the page; the XTM side can fail on its own
      // without hiding the rest.
      const [me, fixes, projects, messages, agreement] = await Promise.all([
        api.me(tk),
        api.myRequests(tk).catch(() => []),
        api.myProjects(tk).catch(() => []),
        api.myMessages(tk).catch(() => []),
        api.myAgreement(tk).catch(() => null),
      ]);
      setState({ status: 'ready', me, fixes, projects, messages, agreement });
    } catch {
      setState((s) => ({ ...s, status: 'error' }));
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  // A push landed while the page is open: show what changed.
  useEffect(() => listenToWorker({ onPush: () => load() }), [load]);

  // ?message=: a clicked "XTM replied" push opens that conversation.
  const wantedMessage = params.get('message');
  useEffect(() => {
    if (!wantedMessage || state.status !== 'ready') return;
    const m = state.messages.find((x) => x.id === wantedMessage);
    if (m) setActiveMessage(m);
    setParams({}, { replace: true });
  }, [wantedMessage, state.status, state.messages, setParams]);

  const me = state.me;
  const rows = mergeRows(state.projects, state.fixes);
  const stats = countRows(rows);
  const member = me?.plan && !ENDED.includes(me.plan.status);
  const first = nameParts(me).firstName || session.user.displayName?.split(' ')[0] || '';

  const onMessageUpdated = (thread) =>
    setState((s) => ({
      ...s,
      messages: s.messages.map((m) =>
        m.id === thread.id ? { ...m, status: thread.status, lastReplyRole: thread.lastReplyRole } : m,
      ),
    }));

  return (
    <div className="dash-inner">
      <header className="dash-head">
        <div className="dash-head-text">
          <span className="eyebrow">{t(a.dashEyebrow)}</span>
          <h1 className="dash-title">
            {t(a.welcomeBack)}
            {first ? (
              <>
                , <em>{first}.</em>
              </>
            ) : (
              '.'
            )}
          </h1>
          <p className="dash-sub">{t(a.dashSub)}</p>
        </div>
        <button type="button" className="dash-ghost" onClick={session.signOut}>
          {t(a.signOut)}
        </button>
      </header>

      {state.status === 'error' && (
        <div className="dash-empty dash-error dash-note" role="alert">
          <span>{t(a.loadError)}</span>
          <button type="button" className="dash-ghost" onClick={load}>
            {t(a.retry)}
          </button>
        </div>
      )}

      {arrival === 'canceled' && (
        <div className="dash-empty dash-note" role="status">
          {t(a.checkoutCanceled)}
        </div>
      )}

      {!me && state.status === 'loading' && <SkeletonBlocks />}

      {me && (
        <>
          <div className="dash-stats">
            <Stat label={t(a.statActive)} value={stats.active} />
            <Stat label={t(a.statDone)} value={stats.done} />
            <Stat label={t(a.statTotal)} value={stats.total} />
          </div>

          <HomePlan
            me={me}
            token={token}
            wanted={wanted}
            arrival={arrival}
            agreement={state.agreement}
            onAgreement={(agreement) => setState((s) => ({ ...s, agreement }))}
          />

          <section className="dash-section" aria-labelledby="dash-requests-h">
            <div className="dash-section-head">
              <h2 id="dash-requests-h">{t(a.myRequestsHeading)}</h2>
              <button type="button" className="dash-cta" onClick={() => setRequestOpen(true)}>
                {t(a.newRequestCta)}
              </button>
            </div>
            {rows.length === 0 ? (
              <div className="dash-empty">{t(a.requestsNone)}</div>
            ) : (
              <div className="dash-table">
                <div className="dash-row dash-row--head">
                  <span>{t(a.colProject)}</span>
                  <span>{t(a.colService)}</span>
                  <span>{t(a.colWhen)}</span>
                  <span>{t(a.colSubmitted)}</span>
                  <span>{t(a.colStatus)}</span>
                </div>
                {rows.map((r) => (
                  <div key={r.key} className="dash-row">
                    <span className="dash-cell-strong">
                      {r.title}
                      {r.detail && <small>{r.detail}</small>}
                    </span>
                    <span>{r.service}</span>
                    <span>
                      {r.when.tag ? (
                        <span className={`dash-tag tone-${r.when.tag}`}>{r.when.tag}</span>
                      ) : (
                        <span className="dash-cell-strong dash-cell-plain">
                          {r.when.text}
                          {r.when.sub && <small>{r.when.sub}</small>}
                        </span>
                      )}
                    </span>
                    <span className="dash-cell-muted">{formatDate(r.submitted)}</span>
                    <span>
                      <span className={`dash-tag ${r.status.tone}`}>{r.status.label}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
            {member && (
              <p className="dash-hint">
                <PhoneText text={a.requestHelp} />
              </p>
            )}
          </section>

          <AccountDocuments
            load={loadDocuments}
            approve={approveQuote}
            decline={declineQuote}
            verify={session.verifyEmail}
            savedSignature={state.agreement?.signature || null}
            signerName={fullName(me)}
          />

          <section className="dash-section" aria-labelledby="dash-messages-h">
            <div className="dash-section-head">
              <h2 id="dash-messages-h">{t(a.messagesHeading)}</h2>
            </div>
            {state.messages.length === 0 ? (
              <div className="dash-empty">{t(a.messagesEmpty)}</div>
            ) : (
              <div className="dash-table dash-table--contacts">
                <div className="dash-row dash-row--head">
                  <span>{t(a.colSubject)}</span>
                  <span>{t(a.colMessage)}</span>
                  <span>{t(a.colSent)}</span>
                  <span>{t(a.colStatus)}</span>
                </div>
                {state.messages.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="dash-row dash-row--click"
                    onClick={() => setActiveMessage(m)}
                    aria-label="Open conversation"
                  >
                    <span className="dash-cell-strong">
                      {m.service || 'Message to XTM'}
                      <small>{m.email}</small>
                    </span>
                    <span className="dash-cell-muted">{m.message || m.preview}</span>
                    <span className="dash-cell-muted">{formatDate(m.createdAt)}</span>
                    <span>
                      <span className={`dash-tag ${m.lastReplyRole === 'admin' ? 'tone-done' : 'tone-muted'}`}>
                        {m.lastReplyRole === 'admin' ? t(a.messageNewReply) : t(a.messageSent)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <PushSettings me={me} token={token} onSaved={(next) => setState((s) => ({ ...s, me: next }))} />

          <Details me={me} token={token} onSaved={(next) => setState((s) => ({ ...s, me: next }))} />

          <DeleteDialog token={token} signOut={session.signOut} />
        </>
      )}

      <RequestModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        onCreated={(project) => setState((s) => ({ ...s, projects: [project, ...s.projects] }))}
        me={me}
        email={session.user.email}
        token={token}
      />

      <ThreadModal
        message={activeMessage}
        onClose={() => setActiveMessage(null)}
        onUpdated={onMessageUpdated}
        token={token}
      />
    </div>
  );
}

const fullName = (me) => {
  const { firstName, lastName } = nameParts(me);
  return [firstName, lastName].filter(Boolean).join(' ') || me?.displayName || '';
};

// The plan agreement under the plan card: a member who hasn't signed for the
// plan they're on is asked to (their plan keeps working meanwhile); a signed
// one opens to read, print or save as a PDF.
function AgreementRow({ me, token, agreement, onAgreement }) {
  const [signing, setSigning] = useState(false);
  const [viewing, setViewing] = useState(false);
  if (!agreement) return null;
  const current = agreement.agreement;
  const reload = async () => onAgreement(await api.myAgreement(await token()).catch(() => agreement));

  return (
    <>
      {agreement.needsSignature ? (
        <div className="agr-card agr-card--ask">
          <p>
            <strong>Sign your plan agreement</strong>
            {current
              ? 'Your plan changed, so the agreement needs your signature for the new one. It takes a minute.'
              : 'Your plan needs a signed agreement on file. It takes a minute, and your plan keeps working meanwhile.'}
          </p>
          <button type="button" className="dash-cta" onClick={() => setSigning(true)}>
            Read and sign
          </button>
        </div>
      ) : current ? (
        <div className="agr-card">
          <p>
            <strong>Plan agreement</strong>
            Signed {longDate(current.signedAt)} by {current.signerName}
          </p>
          <button type="button" className="dash-ghost" onClick={() => setViewing(true)}>
            View
          </button>
        </div>
      ) : null}

      <SignAgreement
        open={signing}
        onClose={() => setSigning(false)}
        load={async () => api.agreementPreview(await token())}
        submit={async (signed) => api.signAgreement(await token(), signed)}
        onSigned={async () => {
          setSigning(false);
          await reload();
        }}
        defaultName={fullName(me)}
        lead="Read it, then sign at the bottom."
      />
      <ViewAgreement open={viewing} onClose={() => setViewing(false)} load={async () => api.agreement(await token(), current.id)} />
    </>
  );
}

// The XTM Home Plan card. With no plan it holds the web sign-up.
function HomePlan({ me, token, wanted, arrival, agreement, onAgreement }) {
  const { t, copy, content } = useCopy();
  const a = copy.account;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const plan = me.plan;
  // No plan to manage: never had one, it ended, or a sign-up wasn't finished.
  const ended = !plan || ENDED.includes(plan.status);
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

  let body;
  if (ended && (arrival === 'waiting' || arrival === 'slow')) {
    // Just back from paying: the plan is on its way, so no second sign-up form.
    body = (
      <div className="dash-plan-card" aria-busy={arrival === 'waiting'}>
        <p className="dash-plan-note" role="status">
          {arrival === 'waiting' && <span className="acct-spinner" aria-hidden="true" />}
          {t(arrival === 'slow' ? a.checkoutSlow : a.checkoutSuccess)}
        </p>
      </div>
    );
  } else if (ended) {
    body = (
      <div className="dash-plan-card">
        <div className="dash-plan-main">
          <span className="dash-plan-name">{t(a.noPlanTitle)}</span>
        </div>
        <div className="dash-plan-join">
          <JoinPlan token={token} initialPlan={wanted?.plan} initialInterval={wanted?.interval} signerName={fullName(me)} />
        </div>
      </div>
    );
  } else {
    const [statusKey, tone] = PLAN_STATUS[plan.status] || ['', 'tone-muted'];
    const when = plan.renewsAt
      ? t(plan.cancelAtPeriodEnd ? a.endsOn : a.renewsOn, { date: longDate(plan.renewsAt) })
      : '';
    body = (
      <div className="dash-plan-card">
        <div className="dash-plan-main">
          <span className="dash-plan-name">
            {t(a.planLine, { plan: tier?.name || plan.id || '' })}
            {plan.interval === 'year' ? `, ${t(a.billYearly).toLowerCase()}` : ''}
          </span>
          {when && <span className="dash-cell-muted">{when}</span>}
        </div>
        {statusKey && <span className={`dash-tag ${tone}`}>{t(a[statusKey])}</span>}
        <button type="button" className="dash-cta" onClick={portal} aria-disabled={busy || undefined}>
          {busy ? '…' : t(a.manageBilling)}
        </button>
        {error && (
          <p className="dash-plan-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <section className="dash-section dash-plan" aria-labelledby="dash-plan-h">
      <div className="dash-section-head">
        <h2 id="dash-plan-h">{t(a.homePlanHeading)}</h2>
      </div>
      {body}
      {!ended && <AgreementRow me={me} token={token} agreement={agreement} onAgreement={onAgreement} />}
    </section>
  );
}

// Name and phone on the one users/{uid} doc both sites share. The server keeps
// displayName (what XTM shows) in step with first and last name.
function Details({ me, token, onSaved }) {
  const { t, copy } = useCopy();
  const a = copy.account;
  const start = { ...nameParts(me), phone: me.phone || '' };
  const [form, setForm] = useState(start);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const dirty = ['firstName', 'lastName', 'phone'].some((k) => form[k] !== start[k]);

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
      setForm({ ...nameParts(next), phone: next.phone || '' });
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
    <section className="dash-section" aria-labelledby="dash-details-h">
      <div className="dash-section-head">
        <h2 id="dash-details-h">{t(a.profileHeading)}</h2>
      </div>
      <form className="dash-card dash-form" onSubmit={save}>
        <div className="dash-field-row">
          <label className="dash-field">
            <span>{t(a.profileFirstName)}</span>
            <input type="text" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} />
          </label>
          <label className="dash-field">
            <span>{t(a.profileLastName)}</span>
            <input type="text" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} />
          </label>
        </div>
        <div className="dash-field-row">
          <label className="dash-field">
            <span>{t(a.profilePhone)}</span>
            <input type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} />
          </label>
          <div className="dash-field">
            <span>{t(a.profileEmail)}</span>
            <p className="dash-field-static">{me.email}</p>
          </div>
        </div>
        <div className="dash-form-foot">
          <button type="submit" className="dash-cta" aria-disabled={busy || !dirty || undefined}>
            {busy ? '…' : t(a.saveProfile)}
          </button>
          {msg.text && (
            <span
              className={msg.kind === 'ok' ? 'dash-saved' : 'dash-save-error'}
              role={msg.kind === 'ok' ? 'status' : 'alert'}
            >
              {msg.text}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}

function Stat({ label, value }) {
  return (
    <div className="dash-stat">
      <span className="dash-stat-num">{value}</span>
      <span className="dash-stat-label">{label}</span>
    </div>
  );
}

function SkeletonBlocks() {
  return (
    <>
      <div className="dash-stats">
        <div className="dash-stat dash-plan-card--loading" />
        <div className="dash-stat dash-plan-card--loading" />
        <div className="dash-stat dash-plan-card--loading" />
      </div>
      <div className="dash-plan-card dash-plan-card--loading" />
      <div className="dash-plan-card dash-plan-card--loading dash-skel-tall" />
    </>
  );
}

// Placeholder while a returning member's account loads (before Firebase says
// who they are). Same blocks the page fills in.
export function Skeleton() {
  return (
    <div className="dash-inner" aria-busy="true">
      <SkeletonBlocks />
    </div>
  );
}
