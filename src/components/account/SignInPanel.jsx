import { useState } from 'react';
import Icon from '../Icon.jsx';
import { AppleMark, GoogleMark } from './BrandMarks.jsx';
import { useCopy } from '../../lib/copy.js';
import PhoneText from './PhoneText.jsx';
import { authErrorKey, quietAuthError } from '../../lib/session.js';

// Apple and Google first, email underneath: the same order as the app's
// sign-in screen and xtm-construction.com. `ready` is false until Firebase has
// loaded, so nothing is clickable before it can work.
export default function SignInPanel({ session, ready }) {
  const { t, copy } = useCopy();
  const a = copy.account;
  const [mode, setMode] = useState('signIn');
  const [busy, setBusy] = useState(null); // 'apple' | 'google' | 'email' | 'reset'
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  const creating = mode === 'create';
  const authBody = t(creating ? a.createBody : a.signInBody) || '';
  const unavailable = session.status === 'unavailable';
  const locked = !ready || Boolean(busy);

  const fail = (err) => {
    if (quietAuthError(err?.code)) return;
    if (err?.code === 'auth/account-exists-with-different-credential') return; // the link notice says it
    setError(t(a[authErrorKey(err?.code)]));
  };

  const run = async (kind, fn) => {
    if (locked) return;
    setBusy(kind);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(null);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run('email', () =>
      creating ? session.createAccount(form) : session.signInWithEmail(form.email, form.password),
    );
  };

  const reset = () => {
    if (!form.email.trim()) {
      setNotice('');
      setError(t(a.resetNeedsEmail));
      return;
    }
    run('reset', async () => {
      await session.resetPassword(form.email);
      setNotice(t(a.resetSent));
    });
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  if (unavailable) {
    return (
      <div className="acct-card acct-auth">
        <p className="acct-note">
          <PhoneText text={a.unavailable} />
        </p>
      </div>
    );
  }

  return (
    <div className="acct-card acct-auth" aria-busy={!ready || undefined}>
      <div className="acct-auth-head">
        <h1 className="acct-title">{t(creating ? a.createTitle : a.signInTitle)}</h1>
        {/* The sub-line is optional: blank content hides it. */}
        {authBody && <p className="acct-auth-body">{authBody}</p>}
      </div>

      {session.pending && (
        <div className="acct-link-notice" role="status">
          <p>{t(a.linkNotice, { email: session.pending.email || 'this email', provider: session.pending.provider })}</p>
          <button type="button" className="acct-text-btn" onClick={session.clearPending}>
            {t(a.linkDismiss)}
          </button>
        </div>
      )}

      <div className="acct-social">
        <button
          type="button"
          className="acct-social-btn acct-social-btn--apple"
          onClick={() => run('apple', session.signInWithApple)}
          aria-disabled={locked || undefined}
          disabled={!ready}
        >
          {busy === 'apple' ? <span className="acct-spinner" aria-hidden="true" /> : <AppleMark />}
          {t(a.appleCta)}
        </button>
        <button
          type="button"
          className="acct-social-btn acct-social-btn--google"
          onClick={() => run('google', session.signInWithGoogle)}
          aria-disabled={locked || undefined}
          disabled={!ready}
        >
          {busy === 'google' ? <span className="acct-spinner" aria-hidden="true" /> : <GoogleMark />}
          {t(a.googleCta)}
        </button>
      </div>

      <p className="acct-divider">{t(a.divider)}</p>

      <form className="acct-form" onSubmit={submit} noValidate>
        {creating && (
          <label className="acct-field">
            <span>{t(a.nameLabel)}</span>
            <input type="text" autoComplete="name" value={form.name} onChange={set('name')} disabled={!ready} />
          </label>
        )}
        <label className="acct-field">
          <span>{t(a.emailLabel)}</span>
          <input
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={form.email}
            onChange={set('email')}
            disabled={!ready}
          />
        </label>
        <label className="acct-field">
          <span className="acct-field-row">
            {t(a.passwordLabel)}
            {!creating && (
              <button type="button" className="acct-text-btn" onClick={reset} disabled={!ready}>
                {t(a.forgotLink)}
              </button>
            )}
          </span>
          <input
            type="password"
            autoComplete={creating ? 'new-password' : 'current-password'}
            required
            minLength={6}
            value={form.password}
            onChange={set('password')}
            disabled={!ready}
          />
        </label>

        {error && (
          <p className="acct-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="acct-success" role="status">
            {notice}
          </p>
        )}

        <button
          type="submit"
          className="btn btn--primary btn--block btn--square"
          aria-disabled={locked || undefined}
          disabled={!ready}
        >
          {busy === 'email' && <span className="acct-spinner" aria-hidden="true" />}
          {t(creating ? a.createCta : a.signInCta)}
          {busy !== 'email' && <Icon name="arrow" size={16} />}
        </button>
      </form>

      <button
        type="button"
        className="acct-switch"
        onClick={() => {
          setMode(creating ? 'signIn' : 'create');
          setError('');
          setNotice('');
        }}
      >
        {t(creating ? a.toSignIn : a.toCreate)}
      </button>
    </div>
  );
}
