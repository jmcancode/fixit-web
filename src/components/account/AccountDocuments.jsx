import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { isComplete } from "../../lib/signature.js";
import SignaturePad from "../signing/SignaturePad.jsx";
import SignatureView from "../signing/SignatureView.jsx";

// Quotes and invoices on the customer's dashboard, the same on
// xtm-construction.com/dashboard and fixitsanantonio.com/account (copied from
// xtmcon-web/src/components/AccountDocuments.jsx: change both).
// A quote waiting on them opens to approve (its invoice comes right back,
// ready to pay) or decline. An invoice opens Stripe's secure page to pay, or
// the receipt once paid; a refund shows under its amount. Each site passes its
// own calls in:
//   load()    -> { quotes, invoices, verifyToSee }
//   approve(id, signed) -> { quote, invoice }, signed being
//             { useSavedSignature: true } or { signature, signerName }
//   savedSignature  { signature, signerName } from the plan agreement, or null
//   signerName      the name a new signature starts with
//   decline(id, reason) -> { quote }
//   verify()  -> sends the email-verification email (Firebase)

const usd = (n) => Number(n || 0).toLocaleString("en-US", { style: "currency", currency: "USD" });
const day = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

const STATUS = {
  quote: { sent: ["waiting on you", "tone-new"], declined: ["declined", "tone-muted"], approved: ["approved", "tone-done"] },
  invoice: {
    open: ["due", "tone-new"],
    paid: ["paid", "tone-done"],
    refunded: ["refunded", "tone-muted"],
    uncollectible: ["closed", "tone-muted"],
  },
};
const statusOf = (d) =>
  d.kind === "invoice" && d.status === "paid" && d.refunded > 0
    ? ["part refunded", "tone-done"]
    : STATUS[d.kind][d.status] || [d.status, "tone-muted"];

const AccountDocuments = ({ load, approve, decline, verify, savedSignature = null, signerName = "" }) => {
  const [state, setState] = useState({ ready: false, quotes: [], invoices: [], verifyToSee: 0, error: "" });
  const [open, setOpen] = useState(null);
  const [verifySent, setVerifySent] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const d = await load();
      setState({ ready: true, quotes: d.quotes || [], invoices: d.invoices || [], verifyToSee: d.verifyToSee || 0, error: "" });
    } catch (e) {
      setState((s) => ({ ...s, ready: true, error: e.message || "Couldn't load your quotes and invoices." }));
    }
  }, [load]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // An approved quote shows through its invoice.
  const rows = [...state.invoices, ...state.quotes.filter((q) => q.status !== "approved")].sort((a, b) =>
    (b.sentAt || "").localeCompare(a.sentAt || ""),
  );
  if (!state.ready || (!rows.length && !state.verifyToSee && !state.error)) return null;

  const sendVerify = async () => {
    try {
      await verify();
      setVerifySent(true);
    } catch {
      setVerifySent(false);
    }
  };

  return (
    <section className="dash-section" aria-labelledby="dash-docs-h">
      <div className="dash-section-head">
        <h2 id="dash-docs-h">Quotes and invoices</h2>
      </div>

      {state.verifyToSee > 0 && (
        <div className="dash-empty dash-note">
          <span>
            {state.verifyToSee === 1 ? "A quote or invoice was" : `${state.verifyToSee} quotes or invoices were`} sent to
            your email. Verify your email to see {state.verifyToSee === 1 ? "it" : "them"}, then come back here.
          </span>
          {verifySent ? (
            <span className="dash-saved" role="status">
              Check your inbox.
            </span>
          ) : (
            <button type="button" className="dash-ghost" onClick={sendVerify}>
              Send the email
            </button>
          )}
        </div>
      )}

      {state.error && <div className="dash-empty dash-error">{state.error}</div>}

      {rows.length > 0 && (
        <div className="dash-table dash-table--docs">
          <div className="dash-row dash-row--head">
            <span>Item</span>
            <span>Amount</span>
            <span>Sent</span>
            <span>Status</span>
            <span aria-hidden="true" />
          </div>
          {rows.map((d) => {
            const [label, tone] = statusOf(d);
            return (
              <div key={`${d.kind}-${d.id}`} className="dash-row">
                <span className="dash-cell-strong">
                  {d.kind === "quote" ? `Quote ${d.number}` : `Invoice${d.number ? ` ${d.number}` : ""}`}
                  <small>{d.title}</small>
                </span>
                {d.kind === "invoice" && d.refunded > 0 ? (
                  <span className="dash-cell-strong">
                    {usd(d.total)}
                    <small>{usd(d.refunded)} refunded</small>
                  </span>
                ) : (
                  <span>{usd(d.total)}</span>
                )}
                <span className="dash-cell-muted">
                  {d.kind === "invoice" && (d.status === "paid" || d.status === "refunded") && d.paidAt ? `Paid ${day(d.paidAt)}` : day(d.sentAt)}
                </span>
                <span>
                  <span className={`dash-tag ${tone}`}>{label}</span>
                </span>
                <span className="dash-doc-action">
                  {d.kind === "quote" ? (
                    <button type="button" className={d.status === "sent" ? "dash-cta" : "dash-ghost"} onClick={() => setOpen(d)}>
                      {d.status === "sent" ? "Review" : "View"}
                    </button>
                  ) : d.payUrl ? (
                    <a className="dash-cta" href={d.payUrl} target="_blank" rel="noopener noreferrer">
                      Pay
                    </a>
                  ) : d.receiptUrl ? (
                    <a className="dash-ghost" href={d.receiptUrl} target="_blank" rel="noopener noreferrer">
                      Receipt
                    </a>
                  ) : null}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <QuoteModal
        quote={open}
        onClose={() => setOpen(null)}
        approve={approve}
        decline={decline}
        onChanged={refresh}
        savedSignature={savedSignature}
        signerName={signerName}
      />
    </section>
  );
};

const QuoteModal = ({ quote, onClose, approve, decline, onChanged, savedSignature, signerName }) => {
  const [step, setStep] = useState("review"); // review | declining | approved | declined
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invoice, setInvoice] = useState(null);
  // Approving is signed: with the saved signature from the plan agreement, or
  // one drawn or typed here.
  const [useSaved, setUseSaved] = useState(Boolean(savedSignature));
  const [sig, setSig] = useState(null);
  const [name, setName] = useState(signerName);

  useEffect(() => {
    if (!quote) return undefined;
    setStep("review");
    setReason("");
    setError("");
    setInvoice(null);
    setUseSaved(Boolean(savedSignature));
    setSig(null);
    setName(signerName);
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quote?.id]);

  const run = async (fn, next) => {
    setBusy(true);
    setError("");
    try {
      const res = await fn();
      if (res?.invoice) setInvoice(res.invoice);
      setStep(next);
      onChanged();
    } catch (e) {
      setError(e.message || "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {quote && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
        >
          <motion.div
            className="modal modal--doc"
            role="dialog"
            aria-modal="true"
            aria-labelledby="doc-title"
            data-lenis-prevent
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="modal-head">
              <div>
                <span className="eyebrow">Quote {quote.number}</span>
                <h2 className="modal-title" id="doc-title">
                  {quote.title}
                </h2>
                <p className="doc-meta">
                  {[quote.from && `From ${quote.from}`, `Sent ${day(quote.sentAt)}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button type="button" className="modal-close" onClick={onClose} aria-label="Close" disabled={busy}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </header>

            <div className="modal-step">
              <table className="doc-lines">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Qty</th>
                    <th scope="col">Price</th>
                    <th scope="col">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.items.map((l, i) => (
                    <tr key={i}>
                      <td>{l.description}</td>
                      <td>{l.qty}</td>
                      <td>{usd(l.unitPrice)}</td>
                      <td>{usd(l.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  {quote.discount > 0 && (
                    <>
                      <tr>
                        <td colSpan={3}>Subtotal</td>
                        <td>{usd(quote.subtotal)}</td>
                      </tr>
                      <tr className="doc-discount">
                        <td colSpan={3}>Home Plan discount ({quote.discountPercent}%)</td>
                        <td>−{usd(quote.discount)}</td>
                      </tr>
                    </>
                  )}
                  <tr className="doc-total">
                    <td colSpan={3}>Total</td>
                    <td>{usd(quote.total)}</td>
                  </tr>
                </tfoot>
              </table>
              {quote.note && <p className="doc-note">{quote.note}</p>}

              {step === "review" && quote.status === "sent" && (
                <div className="sig-approve">
                  <h3>Sign to approve</h3>
                  {useSaved && savedSignature ? (
                    <>
                      <p>The signature from your plan agreement goes on this approval.</p>
                      <div className="sig-paper sig-paper--static">
                        <SignatureView signature={savedSignature.signature} />
                        <span className="sig-line" aria-hidden="true" />
                      </div>
                      <button type="button" className="sig-link" onClick={() => setUseSaved(false)}>
                        Sign a different way
                      </button>
                    </>
                  ) : (
                    <>
                      <label className="dash-field">
                        <span>Your full name</span>
                        <input type="text" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
                      </label>
                      <SignaturePad value={sig} onChange={setSig} typedName={name.trim()} />
                      {savedSignature && (
                        <button type="button" className="sig-link" onClick={() => setUseSaved(true)}>
                          Use my saved signature
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
              {quote.status === "approved" && quote.signature && step === "review" && (
                <div className="sig-approve">
                  <h3>Signed by {quote.signedBy}</h3>
                  <div className="sig-paper sig-paper--static">
                    <SignatureView signature={quote.signature} />
                    <span className="sig-line" aria-hidden="true" />
                  </div>
                </div>
              )}

              {step === "declining" && (
                <label className="dash-field doc-reason">
                  <span>Anything we should know? (optional)</span>
                  <textarea rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
                </label>
              )}
              {step === "approved" && (
                <p className="doc-done" role="status">
                  Approved. Your invoice is ready{invoice?.payUrl ? "; pay it on Stripe's secure page." : "."}
                </p>
              )}
              {step === "declined" && (
                <p className="doc-done" role="status">
                  Declined. We let the crew know.
                </p>
              )}
              {quote.status === "declined" && step === "review" && (
                <p className="doc-meta">You declined this quote{quote.declineReason ? `: ${quote.declineReason}` : "."}</p>
              )}
            </div>

            {error && (
              <div className="modal-error" role="alert">
                {error}
              </div>
            )}

            <footer className="modal-foot">
              {step === "review" && quote.status === "sent" && (
                <>
                  <button type="button" className="modal-ghost" onClick={() => setStep("declining")} disabled={busy}>
                    Decline
                  </button>
                  <button
                    type="button"
                    className="modal-primary"
                    onClick={() =>
                      run(
                        () =>
                          approve(
                            quote.id,
                            useSaved && savedSignature ? { useSavedSignature: true } : { signature: sig, signerName: name.trim() },
                          ),
                        "approved",
                      )
                    }
                    disabled={busy || !(useSaved && savedSignature) && !(isComplete(sig) && name.trim().length >= 2)}
                  >
                    {busy ? "Approving…" : `Approve ${usd(quote.total)}`}
                  </button>
                </>
              )}
              {step === "declining" && (
                <>
                  <button type="button" className="modal-ghost" onClick={() => setStep("review")} disabled={busy}>
                    Keep it open
                  </button>
                  <button type="button" className="modal-danger" onClick={() => run(() => decline(quote.id, reason), "declined")} disabled={busy}>
                    {busy ? "Declining…" : "Decline quote"}
                  </button>
                </>
              )}
              {step === "approved" && (
                <>
                  <button type="button" className="modal-ghost" onClick={onClose}>
                    Later
                  </button>
                  {invoice?.payUrl && (
                    <a className="modal-primary" href={invoice.payUrl} target="_blank" rel="noopener noreferrer">
                      Pay {usd(invoice.total)}
                    </a>
                  )}
                </>
              )}
              {(step === "declined" || (step === "review" && quote.status !== "sent")) && (
                <button type="button" className="modal-ghost" onClick={onClose}>
                  Close
                </button>
              )}
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default AccountDocuments;
