import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Icon from '../Icon.jsx';
import { api } from '../../lib/api.js';
import { useCopy } from '../../lib/copy.js';
import '../../styles/modal.css';

// Delete my account, same as xtm-construction.com/dashboard: one login covers
// both sites and the app, so this deletes it everywhere (DELETE /v1/me, the
// call the app makes). /delete-account stays as the page Google Play links to.
export default function DeleteDialog({ token, signOut }) {
  const { t, copy } = useCopy();
  const a = copy.account;
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && !busy && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy]);

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api.deleteMe(await token());
      await Promise.resolve(signOut()).catch(() => {});
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || t(a.errGeneric));
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="dash-delete" onClick={() => setOpen(true)}>
        <Icon name="trash" size={14} />
        {t(a.deleteLink)}
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              className="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onMouseDown={(e) => e.target === e.currentTarget && !busy && setOpen(false)}
            >
              <motion.div
                className="modal modal--confirm"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="dash-delete-h"
                aria-describedby="dash-delete-body"
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <header className="modal-head">
                  <h2 className="modal-title" id="dash-delete-h">
                    {t(a.deleteTitle)}
                  </h2>
                </header>
                <div className="modal-step">
                  <p className="modal-copy" id="dash-delete-body">
                    {t(a.deleteBody)}
                  </p>
                </div>
                {error && (
                  <div className="modal-error" role="alert">
                    {error}
                  </div>
                )}
                <footer className="modal-foot">
                  <button type="button" className="modal-ghost" onClick={() => setOpen(false)} disabled={busy}>
                    {t(a.deleteKeep)}
                  </button>
                  <button type="button" className="modal-danger" onClick={remove} disabled={busy}>
                    {busy ? '…' : t(a.deleteConfirm)}
                  </button>
                </footer>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
