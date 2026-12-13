// Signatures on the plan agreement and on quote approvals, drawn or typed.
// Shared with xtm-construction.com (xtmcon-web/src/lib/signature.js) and the
// app (fixit-mobile/src/lib/signature.ts): change all three. The server checks
// the same shape (fixit-server/src/utils/signature.js):
//
//   draw  { method: 'draw', ink, strokes: [{ p: [x, y, x, y, ...] }] }
//         points in a 600 by 200 box, one stroke per pen-down
//   type  { method: 'type', ink, text, font: 'mrs-saint-delafield' }

export const BOX = { width: 600, height: 200 };
export const INKS = { black: '#15181d', blue: '#1d3f9e' };
export const FONT = 'mrs-saint-delafield';
// The CSS family the typed signature is set in (styles/signature.css).
export const FONT_FAMILY = "'Signature Script', 'Snell Roundhand', 'Brush Script MT', cursive";

/** Typed names shrink to fit the box (the app uses the same sizes). */
export const typedSize = (text) => Math.max(40, Math.min(84, 1050 / Math.max((text || '').length, 1)));

/** An SVG path through a stroke's points, smoothed with curves through the midpoints. */
export function strokePath(p) {
  if (!p || p.length < 2) return '';
  if (p.length === 2) return `M${p[0]} ${p[1]}l0.1 0`; // a dot
  if (p.length === 4) return `M${p[0]} ${p[1]}L${p[2]} ${p[3]}`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) {
    const mx = (p[i] + p[i + 2]) / 2;
    const my = (p[i + 1] + p[i + 3]) / 2;
    d += `Q${p[i]} ${p[i + 1]} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
}

/** Enough ink to count as a signature, the same test the server uses. */
export function hasEnoughInk(strokes) {
  let length = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const { p } of strokes || []) {
    for (let i = 0; i < p.length; i += 2) {
      if (i) length += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
      minX = Math.min(minX, p[i]);
      maxX = Math.max(maxX, p[i]);
      minY = Math.min(minY, p[i + 1]);
      maxY = Math.max(maxY, p[i + 1]);
    }
  }
  return length >= 120 && Math.max(maxX - minX, maxY - minY) >= 50;
}

/** True when a signature is ready to send. */
export function isComplete(sig) {
  if (!sig) return false;
  if (sig.method === 'type') return /\p{L}/u.test(sig.text || '') && sig.text.trim().length >= 2;
  return sig.method === 'draw' && hasEnoughInk(sig.strokes);
}
