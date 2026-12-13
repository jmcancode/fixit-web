import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { isComplete } from "../../lib/signature.js";
import AgreementDocument from "./AgreementDocument.jsx";
import SignaturePad from "./SignaturePad.jsx";
import SignatureView from "./SignatureView.jsx";
import "../../styles/signature.css";

// Read and sign the Home Maintenance Plan Agreement, or see a signed copy.
// Shared by fixitsanantonio.com and xtm-construction.com: change both.
//
// <SignAgreement> loads the agreement for the plan (load), shows it, and
// signs it (submit) with a drawn or typed signature, the signer's full name
// and their consent to sign electronically. <ViewAgreement> shows a signed
// copy with its signature, and prints or saves it as a PDF.

const longDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";

function Shell({ open, onClose, busy, labelledBy, children, printable }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={`modal-backdrop ${printable ? "agr-print-root" : ""}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
        >
          <motion.div
            className="modal modal--agreement"
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            data-lenis-prevent
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Close({ onClose, disabled }) {
  return (
    <button type="button" className="modal-close agr-no-print" onClick={onClose} aria-label="Close" disabled={disabled}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function SignAgreement({ open, onClose, load, submit, onSigned, defaultName = "", submitLabel = "Sign agreement", lead }) {
  const titleId = useId();
  const [state, setState] = useState({ status: "loading", document: null, consent: "" });
  const [name, setName] = useState(defaultName);
  const [signature, setSignature] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let live = true;
    setState({ status: "loading", document: null, consent: "" });
    setName(defaultName);
    setSignature(null);
    setAgreed(false);
    setError("");
    load()
      .then((d) => live && setState({ status: "ready", document: d.document, consent: d.consent }))
      .catch((e) => live && setState({ status: "error", document: null, consent: "", message: e.message }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const ready = state.status === "ready" && name.trim().length >= 2 && isComplete(signature) && agreed;

  const sign = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await submit({ signature, signerName: name.trim(), consent: true });
      onSigned?.(result);
    } catch (e) {
      setError(e.message || "Something went wrong. Try again.");
      setBusy(false);
      return;
    }
    setBusy(false);
  };

  return (
    <Shell open={open} onClose={onClose} busy={busy} labelledBy={titleId}>
      <header className="modal-head">
        <div>
          <span className="eyebrow">Plan agreement</span>
          <h2 className="modal-title" id={titleId}>
            {state.document?.title || "Home Maintenance Plan Agreement"}
          </h2>
          {lead && <p className="doc-meta">{lead}</p>}
        </div>
        <Close onClose={onClose} disabled={busy} />
      </header>

      <div className="modal-step agr-step">
        {state.status === "loading" && <div className="agr-loading" aria-busy="true" aria-label="Loading the agreement" />}
        {state.status === "error" && (
          <p className="modal-error agr-inline-error" role="alert">
            {state.message || "We couldn't load the agreement. Try again."}
          </p>
        )}
        {state.status === "ready" && (
          <>
            <AgreementDocument document={state.document} />

            <section className="agr-sign" aria-labelledby={`${titleId}-sign`}>
              <h3 id={`${titleId}-sign`}>Sign</h3>
              <label className="dash-field agr-name">
                <span>Your full name</span>
                <input type="text" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <SignaturePad value={signature} onChange={setSignature} typedName={name.trim()} />
              <label className="agr-consent">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                <span>{state.consent}</span>
              </label>
            </section>
          </>
        )}
      </div>

      {error && (
        <div className="modal-error" role="alert">
          {error}
        </div>
      )}

      <footer className="modal-foot">
        <button type="button" className="modal-ghost" onClick={onClose} disabled={busy}>
          Not now
        </button>
        <button type="button" className="modal-primary" onClick={sign} disabled={!ready || busy}>
          {busy ? "Signing…" : submitLabel}
        </button>
      </footer>
    </Shell>
  );
}

export function ViewAgreement({ open, onClose, load }) {
  const titleId = useId();
  const [state, setState] = useState({ status: "loading", agreement: null });

  useEffect(() => {
    if (!open) return;
    let live = true;
    setState({ status: "loading", agreement: null });
    load()
      .then((agreement) => live && setState({ status: "ready", agreement }))
      .catch((e) => live && setState({ status: "error", agreement: null, message: e.message }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Print only the agreement: the page behind it hides while printing.
  const print = () => {
    document.documentElement.classList.add("agr-printing");
    const done = () => {
      document.documentElement.classList.remove("agr-printing");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  };

  const a = state.agreement;
  return (
    <Shell open={open} onClose={onClose} labelledBy={titleId} printable>
      <header className="modal-head">
        <div>
          <span className="eyebrow">Signed agreement</span>
          <h2 className="modal-title" id={titleId}>
            {a?.document?.title || "Home Maintenance Plan Agreement"}
          </h2>
          {a && (
            <p className="doc-meta">
              Signed by {a.signerName} on {longDate(a.signedAt)}
            </p>
          )}
        </div>
        <Close onClose={onClose} />
      </header>

      <div className="modal-step agr-step">
        {state.status === "loading" && <div className="agr-loading" aria-busy="true" aria-label="Loading the agreement" />}
        {state.status === "error" && (
          <p className="modal-error agr-inline-error" role="alert">
            {state.message || "We couldn't load the agreement. Try again."}
          </p>
        )}
        {a && (
          <>
            <AgreementDocument document={a.document} />
            <section className="agr-sign agr-signed">
              <h3>Signature</h3>
              <div className="sig-paper sig-paper--static">
                <SignatureView signature={a.signature} />
                <span className="sig-line" aria-hidden="true" />
              </div>
              <p className="agr-signed-by">
                {a.signerName}, {longDate(a.signedAt)}
                {a.signature?.method === "type" ? " (typed)" : ""}
              </p>
              {a.consent && <p className="agr-consent-text">{a.consent}</p>}
            </section>
          </>
        )}
      </div>

      <footer className="modal-foot agr-no-print">
        <button type="button" className="modal-ghost" onClick={onClose}>
          Close
        </button>
        <button type="button" className="modal-primary" onClick={print} disabled={!a}>
          Print or save as PDF
        </button>
      </footer>
    </Shell>
  );
}
