import { useCallback, useEffect, useId, useRef, useState } from "react";
import { BOX, FONT, INKS, hasEnoughInk } from "../../lib/signature.js";
import SignatureView from "./SignatureView.jsx";
import "../../styles/signature.css";

// Sign by drawing (mouse, finger or stylus) or by typing a name, in black or
// blue ink. Shared by fixitsanantonio.com and xtm-construction.com
// (xtmcon-web/src/components/signing): change both.
//
//   value     the signature so far, or null
//   onChange  (signature) => void, every change
//   typedName what Type starts with (the signer's name)
//
// The drawing is kept as points in a 600 by 200 box (lib/signature.js), so it
// looks the same at any size and the server can check it.

const MIN_STEP = 1.5; // box units between kept points

export default function SignaturePad({ value, onChange, typedName = "" }) {
  const id = useId();
  const [method, setMethod] = useState(value?.method || "draw");
  const [ink, setInk] = useState(value?.ink || "black");
  const [strokes, setStrokesState] = useState(value?.method === "draw" ? value.strokes : []);
  // The strokes as of now, for the pointer handlers between renders.
  const strokesRef = useRef(strokes);
  const setStrokes = (next) => {
    strokesRef.current = next;
    setStrokesState(next);
  };
  const [text, setText] = useState(value?.method === "type" ? value.text : typedName);
  const svgRef = useRef(null);
  const drawing = useRef(null); // the stroke in progress

  // Type starts with their name until they change it.
  const touchedText = useRef(value?.method === "type");
  useEffect(() => {
    if (!touchedText.current) setText(typedName);
  }, [typedName]);

  const emit = useCallback(
    (next) => {
      const m = next.method ?? method;
      const k = next.ink ?? ink;
      onChange(
        m === "type"
          ? { method: "type", ink: k, text: (next.text ?? text).trim(), font: FONT }
          : { method: "draw", ink: k, strokes: next.strokes ?? strokes },
      );
    },
    [method, ink, text, strokes, onChange],
  );

  // Where a pointer is, in the box's units.
  const point = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * BOX.width;
    const y = ((e.clientY - r.top) / r.height) * BOX.height;
    return [Math.round(Math.min(Math.max(x, 0), BOX.width) * 10) / 10, Math.round(Math.min(Math.max(y, 0), BOX.height) * 10) / 10];
  };

  const down = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    svgRef.current.setPointerCapture?.(e.pointerId);
    const [x, y] = point(e);
    drawing.current = { p: [x, y] };
    setStrokes([...strokesRef.current, { p: [x, y] }]);
  };

  const move = (e) => {
    const cur = drawing.current;
    if (!cur) return;
    const events = e.nativeEvent.getCoalescedEvents?.() || [e];
    let changed = false;
    for (const ev of events.length ? events : [e]) {
      const [x, y] = point(ev);
      const lx = cur.p[cur.p.length - 2];
      const ly = cur.p[cur.p.length - 1];
      if (Math.hypot(x - lx, y - ly) >= MIN_STEP) {
        cur.p.push(x, y);
        changed = true;
      }
    }
    if (changed) setStrokes([...strokesRef.current.slice(0, -1), { p: [...cur.p] }]);
  };

  const up = () => {
    if (!drawing.current) return;
    const done = { p: [...drawing.current.p] };
    drawing.current = null;
    const next = [...strokesRef.current.slice(0, -1), done];
    setStrokes(next);
    emit({ strokes: next });
  };

  const clear = () => {
    setStrokes([]);
    emit({ strokes: [] });
  };

  const pickMethod = (m) => {
    setMethod(m);
    emit({ method: m });
  };
  const pickInk = (k) => {
    setInk(k);
    emit({ ink: k });
  };

  const typed = method === "type";
  const ready = typed ? text.trim().length >= 2 : hasEnoughInk(strokes);

  return (
    <div className="sig">
      <div className="sig-bar">
        <div className="sig-seg" role="radiogroup" aria-label="How to sign">
          {[
            ["draw", "Draw"],
            ["type", "Type"],
          ].map(([m, label]) => (
            <button key={m} type="button" role="radio" aria-checked={method === m} className={method === m ? "is-on" : ""} onClick={() => pickMethod(m)}>
              {label}
            </button>
          ))}
        </div>
        <div className="sig-inks" role="radiogroup" aria-label="Ink">
          {Object.entries(INKS).map(([k, color]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={ink === k}
              className={ink === k ? "is-on" : ""}
              onClick={() => pickInk(k)}
            >
              <span className="sig-swatch" style={{ background: color }} aria-hidden="true" />
              {k === "black" ? "Black" : "Blue"}
            </button>
          ))}
        </div>
      </div>

      {typed ? (
        <>
          <label className="sig-type" htmlFor={`${id}-text`}>
            <span>Type your name</span>
            <input
              id={`${id}-text`}
              type="text"
              autoComplete="name"
              maxLength={60}
              value={text}
              onChange={(e) => {
                touchedText.current = true;
                setText(e.target.value);
                emit({ text: e.target.value });
              }}
            />
          </label>
          <div className="sig-paper" aria-hidden="true">
            {text.trim() ? (
              <SignatureView signature={{ method: "type", ink, text: text.trim(), font: FONT }} />
            ) : (
              <svg viewBox={`0 0 ${BOX.width} ${BOX.height}`} />
            )}
            <span className="sig-line" />
          </div>
        </>
      ) : (
        <div className="sig-paper sig-paper--draw">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${BOX.width} ${BOX.height}`}
            role="img"
            aria-label={strokes.length ? "Your drawn signature" : "Signature box. Draw your signature here, or choose Type."}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onLostPointerCapture={up}
          >
            <SignatureView.Strokes strokes={strokes} color={INKS[ink]} />
          </svg>
          <span className="sig-line" aria-hidden="true" />
          {!strokes.length && (
            <span className="sig-placeholder" aria-hidden="true">
              Sign here
            </span>
          )}
        </div>
      )}

      <div className="sig-foot">
        <span className="sig-hint" aria-live="polite">
          {typed
            ? "Your name, set as a signature."
            : strokes.length && !ready
              ? "Keep going: sign your full signature."
              : "Use your mouse, finger or stylus."}
        </span>
        {!typed && strokes.length > 0 && (
          <button type="button" className="sig-clear" onClick={clear}>
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
