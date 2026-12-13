import { Fragment } from "react";

// The Home Maintenance Plan Agreement as fixit-server builds it
// (content/agreement.js): the member and plan details, then the Terms with
// every number filled in. Text keeps **bold** and [label](/path). Shared by
// fixitsanantonio.com and xtm-construction.com: change both.

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/;

function Inline({ text }) {
  // **bold** first, then links inside each piece.
  return String(text || "")
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
      const pieces = [];
      let rest = part;
      let m;
      let k = 0;
      while ((m = rest.match(LINK))) {
        pieces.push(<Fragment key={k++}>{rest.slice(0, m.index)}</Fragment>);
        const [, label, href] = m;
        const ok = /^(\/|https:|mailto:|tel:)/.test(href);
        pieces.push(
          ok ? (
            <a key={k++} href={href.startsWith("/") ? `https://fixitsanantonio.com${href}` : href} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          ) : (
            <Fragment key={k++}>{label}</Fragment>
          ),
        );
        rest = rest.slice(m.index + m[0].length);
      }
      pieces.push(<Fragment key={k++}>{rest}</Fragment>);
      return <Fragment key={i}>{pieces}</Fragment>;
    });
}

export default function AgreementDocument({ document: doc }) {
  if (!doc) return null;
  return (
    <article className="agr-doc">
      <dl className="agr-details">
        {doc.details.map((d) => (
          <div key={d.label}>
            <dt>{d.label}</dt>
            <dd>{d.value}</dd>
          </div>
        ))}
      </dl>
      {doc.intro && <p className="agr-intro">{doc.intro}</p>}
      {doc.sections.map((s, i) => (
        <section key={s.heading} className="agr-section">
          <h3>
            {i + 1}. {s.heading}
          </h3>
          {s.blocks.map((b, j) =>
            b.ul ? (
              <ul key={j}>
                {b.ul.map((item, n) => (
                  <li key={n}>
                    <Inline text={item} />
                  </li>
                ))}
              </ul>
            ) : (
              <p key={j}>
                <Inline text={b.p} />
              </p>
            ),
          )}
        </section>
      ))}
      {doc.version && <p className="agr-version">Terms dated {doc.version}.</p>}
    </article>
  );
}
