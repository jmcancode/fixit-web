import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useCopy } from '../../lib/copy.js';
import { disablePush, enablePush, pushState, syncPush } from '../../lib/webPush.js';

// Notifications on this device, and the account-wide Offers and news opt-in.
// Turning push on or off here only affects this browser; the member's phones
// keep their own setting. On iPhone and iPad it asks for the Home Screen first,
// since Safari only allows web push from an installed site.
export default function PushSettings({ me, token, onSaved }) {
  const { t, copy } = useCopy();
  const a = copy.account;
  // Worked out after mount: the page is prerendered without a browser.
  const [state, setState] = useState('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const promos = me.notify?.promos === true;

  useEffect(() => {
    const now = pushState();
    setState(now);
    if (now === 'on') token().then(syncPush).catch(() => {});
  }, [token]);

  const turnOn = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const tk = await token();
      // Push switched off for the whole account (in the app) would stop these too.
      if (me.notify?.push === false) onSaved(await api.updateMe(tk, { notify: { push: true } }));
      setState(await enablePush(tk));
    } catch {
      setError(t(a.notifyError));
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setState(await disablePush(await token()));
    } finally {
      setBusy(false);
    }
  };

  const setOffers = async (on) => {
    const before = me;
    onSaved({ ...me, notify: { ...me.notify, promos: on } });
    try {
      onSaved(await api.updateMe(await token(), { notify: { promos: on } }));
    } catch {
      onSaved(before);
    }
  };

  const note = {
    install: a.notifyInstall,
    blocked: a.notifyBlocked,
    unsupported: a.notifyUnsupported,
  }[state];

  return (
    <section className="dash-section" aria-labelledby="dash-notify-h">
      <div className="dash-section-head">
        <h2 id="dash-notify-h">{t(a.notifyHeading)}</h2>
      </div>
      <div className="dash-card dash-notify">
        <p className="dash-notify-body">{t(a.notifyBody)}</p>
        {state === 'on' && (
          <div className="dash-notify-row">
            <span className="dash-tag tone-done">{t(a.notifyOn)}</span>
            <button type="button" className="dash-ghost" onClick={turnOff} aria-disabled={busy || undefined}>
              {t(a.notifyTurnOff)}
            </button>
          </div>
        )}
        {state === 'off' && (
          <div className="dash-notify-row">
            <button type="button" className="dash-cta" onClick={turnOn} aria-disabled={busy || undefined}>
              {busy ? '…' : t(a.notifyTurnOn)}
            </button>
          </div>
        )}
        {note && <p className="dash-hint">{t(note)}</p>}
        {error && (
          <p className="dash-save-error" role="alert">
            {error}
          </p>
        )}
        <label className="dash-notify-switch">
          <input type="checkbox" checked={promos} onChange={(e) => setOffers(e.target.checked)} />
          <span>
            <strong>{t(a.notifyOffers)}</strong>
            <small>{t(a.notifyOffersHint)}</small>
          </span>
        </label>
      </div>
    </section>
  );
}
