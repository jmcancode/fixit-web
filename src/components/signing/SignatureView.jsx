import { BOX, FONT_FAMILY, INKS, strokePath, typedSize } from "../../lib/signature.js";

// A signature, drawn or typed, as an SVG that scales to its box. Shared by
// fixitsanantonio.com and xtm-construction.com: change both.

function Strokes({ strokes, color }) {
  return (
    <g fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
      {(strokes || []).map((s, i) => (
        <path key={i} d={strokePath(s.p)} />
      ))}
    </g>
  );
}

export default function SignatureView({ signature, className = "", title }) {
  if (!signature) return null;
  const color = INKS[signature.ink] || INKS.black;
  return (
    <svg
      className={`sig-view ${className}`}
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={title || (signature.method === "type" ? `Signature: ${signature.text}` : "Signature")}
      preserveAspectRatio="xMidYMid meet"
    >
      {signature.method === "type" ? (
        <text
          x={BOX.width / 2}
          y={BOX.height * 0.64}
          textAnchor="middle"
          fill={color}
          style={{ fontFamily: FONT_FAMILY, fontSize: typedSize(signature.text) }}
        >
          {signature.text}
        </text>
      ) : (
        <Strokes strokes={signature.strokes} color={color} />
      )}
    </svg>
  );
}

SignatureView.Strokes = Strokes;
