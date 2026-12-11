import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../../lib/api.js';
import '../../styles/modal.css';
import '../../styles/thread.css';

// One XTM conversation, as the customer sees it on xtm-construction.com
// (xtmcon-web/src/components/MessageThread.jsx, role "customer"). Reads and
// replies go through fixit-server, which checks the thread is theirs.

const stamp = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : 'Sending';

export default function ThreadModal({ message, onClose, onUpdated, token }) {
  const open = Boolean(message);
  const [thread, setThread] = useState(null);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (!message?.id) return undefined;
    let live = true;
    setThread(null);
    setBody('');
    setError('');
    (async () => {
      try {
        const t = await api.myMessage(await token(), message.id);
        if (live) setThread(t);
      } catch (err) {
        if (live) setError(err.message || "Couldn't load this conversation.");
      }
    })();
    return () => {
      live = false;
    };
  }, [message?.id, token]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [thread?.replies?.length]);

  const send = async (e) => {
    e.preventDefault();
    const text = body.trim();
    if (!text || sending || !message) return;
    setSending(true);
    setError('');
    try {
      const next = await api.replyToMessage(await token(), message.id, text);
      setThread(next);
      setBody('');
      onUpdated?.(next);
    } catch (err) {
      setError(err.message || "Couldn't send. Try again.");
    } finally {
      setSending(false);
    }
  };

  const m = thread || message;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            className="modal thread"
            role="dialog"
            aria-modal="true"
            aria-label="Message thread"
            data-lenis-prevent
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="modal-head">
              <div>
                <span className="thread-eyebrow">Conversation with XTM</span>
                <h3 className="modal-title">XTM Construction</h3>
                <div className="thread-meta">
                  {m.service && <span>{m.service}</span>}
                  <span>{stamp(m.createdAt)}</span>
                </div>
              </div>
              <button type="button" className="modal-close" onClick={onClose} aria-label="Close conversation">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="thread-body" aria-busy={!thread}>
              <div className="thread-msg thread-msg--customer">
                <div className="thread-msg-head">
                  <strong>{m.name || 'You'}</strong>
                  <span>{stamp(m.createdAt)}</span>
                </div>
                <p>{m.message || m.preview}</p>
              </div>

              {(thread?.replies || []).map((r) => (
                <div key={r.id} className={`thread-msg thread-msg--${r.role === 'admin' ? 'admin' : 'customer'}`}>
                  <div className="thread-msg-head">
                    <strong>
                      {r.role === 'admin' ? r.authorName || 'XTM Construction' : r.authorName || m.name || 'You'}
                    </strong>
                    <span>{stamp(r.createdAt)}</span>
                  </div>
                  <p>{r.body}</p>
                </div>
              ))}
              <div ref={endRef} />
            </div>

            {error && (
              <div className="modal-error" role="alert">
                {error}
              </div>
            )}

            <form className="thread-composer" onSubmit={send}>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write a reply"
                aria-label="Write a reply"
                rows={3}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(e);
                }}
              />
              <div className="thread-composer-foot">
                <span className="thread-hint">⌘ + Enter to send</span>
                <button type="submit" className="modal-primary" disabled={!body.trim() || sending || !thread}>
                  {sending ? 'Sending' : 'Send reply'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
