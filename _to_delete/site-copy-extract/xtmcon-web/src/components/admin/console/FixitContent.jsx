// Plans + content: everything fixitsanantonio.com and the Fix It app show,
// published through the server. The server checks every field before it goes
// live and keeps the previous version, so a mistake is refused with a reason
// instead of breaking a screen.

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { FiArrowDown, FiArrowUp, FiExternalLink, FiPlus, FiTrash2 } from "react-icons/fi";
import { fixit, useFixit } from "../../../lib/fixitApi";
import { Empty, ErrorNote, PageHead, Skeleton } from "./ui";
import { ago, dateTime } from "./format";

const TABS = [
  { id: "plans", key: "plans", label: "Plans" },
  { id: "checklist", key: "checklist", label: "Checklist" },
  { id: "faq", key: "faq", label: "FAQ" },
  { id: "landing", key: "landing", label: "Site copy" },
  { id: "legal", key: "legal", label: "Legal pages" },
  { id: "scheduling", key: "config", label: "Scheduling" },
  { id: "business", key: "config", label: "Business info" },
];

/* ------------------------------ draft helpers ------------------------------ */

const getIn = (obj, path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
const setIn = (obj, path, value) => {
  const [head, ...rest] = path.split(".");
  const copy = Array.isArray(obj) ? [...obj] : { ...obj };
  copy[head] = rest.length ? setIn(obj?.[head] ?? (/^\d+$/.test(rest[0]) ? [] : {}), rest.join("."), value) : value;
  return copy;
};
const slugify = (s, taken = []) => {
  const base = (s || "item").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 36) || "item";
  let id = base;
  for (let n = 2; taken.includes(id); n += 1) id = `${base}-${n}`;
  return id;
};
const sentence = (msg) => (msg ? `${msg[0].toUpperCase()}${msg.slice(1)}.` : null);
const humanize = (k) =>
  k
    .replace(/([a-z])([A-Z0-9])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/ (\w)/g, (m) => m.toLowerCase());

const Draft = createContext(null);
const useDraftCtx = () => useContext(Draft);

/* --------------------------------- fields --------------------------------- */

const Text = ({ path, label, hint, multiline, rows = 3, placeholder, nullable, type = "text", ...rest }) => {
  const { draft, set, errorAt } = useDraftCtx();
  const value = getIn(draft, path);
  const err = errorAt(path);
  const id = `f-${path}`;
  const onChange = (e) => set(path, nullable && e.target.value.trim() === "" ? null : e.target.value);
  return (
    <label className={`cx-field ${err ? "has-error" : ""}`} htmlFor={id}>
      <span>{label}</span>
      {multiline ? (
        <textarea id={id} rows={rows} value={value ?? ""} placeholder={placeholder} onChange={onChange} aria-invalid={!!err} {...rest} />
      ) : (
        <input id={id} type={type} value={value ?? ""} placeholder={placeholder} onChange={onChange} aria-invalid={!!err} {...rest} />
      )}
      {err ? <small className="cx-field-error">{sentence(err)}</small> : hint && <small>{hint}</small>}
    </label>
  );
};

/** Whole number, or null when blank (where allowed). */
const NumberField = ({ path, label, hint, nullable, min, max, step = 1, decimal = false }) => {
  const { draft, set, errorAt } = useDraftCtx();
  const value = getIn(draft, path);
  const err = errorAt(path);
  return (
    <label className={`cx-field ${err ? "has-error" : ""}`}>
      <span>{label}</span>
      <input
        type="number"
        inputMode={decimal ? "decimal" : "numeric"}
        min={min}
        max={max}
        step={step}
        value={value ?? ""}
        placeholder={nullable ? "Not set" : undefined}
        aria-invalid={!!err}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === "") return set(path, nullable ? null : 0);
          const n = decimal ? Number(raw) : parseInt(raw, 10);
          set(path, Number.isFinite(n) ? n : null);
        }}
      />
      {err ? <small className="cx-field-error">{sentence(err)}</small> : hint && <small>{hint}</small>}
    </label>
  );
};

/** A list of short strings edited one per line. */
const Lines = ({ path, label, hint, rows = 3 }) => {
  const { draft, set, errorAt, errorsUnder } = useDraftCtx();
  const list = useMemo(() => getIn(draft, path) || [], [draft, path]);
  const [text, setText] = useState(list.join("\n"));
  useEffect(() => setText((t) => (t.split("\n").filter((l) => l.trim()).join("\n") === list.join("\n") ? t : list.join("\n"))), [list]);
  const err = errorAt(path) || errorsUnder(path)[0];
  return (
    <label className={`cx-field ${err ? "has-error" : ""}`}>
      <span>{label}</span>
      <textarea
        rows={rows}
        value={text}
        aria-invalid={!!err}
        onChange={(e) => {
          setText(e.target.value);
          set(
            path,
            e.target.value
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean),
          );
        }}
      />
      {err ? <small className="cx-field-error">{sentence(err)}</small> : <small>{hint || "One per line."}</small>}
    </label>
  );
};

const Switch = ({ checked, onChange, label, hint, disabled }) => (
  <label className={`cx-switch ${disabled ? "is-disabled" : ""}`}>
    <input type="checkbox" role="switch" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span className="cx-switch-track" aria-hidden />
    <span className="cx-switch-copy">
      <span>{label}</span>
      {hint && <small>{hint}</small>}
    </span>
  </label>
);

const RowTools = ({ index, length, onMove, onRemove, label, canRemove = true }) => (
  <div className="cx-row-tools">
    <button type="button" className="cx-icon-btn" disabled={index === 0} onClick={() => onMove(index, -1)} aria-label={`Move ${label} up`}>
      <FiArrowUp aria-hidden />
    </button>
    <button type="button" className="cx-icon-btn" disabled={index === length - 1} onClick={() => onMove(index, 1)} aria-label={`Move ${label} down`}>
      <FiArrowDown aria-hidden />
    </button>
    <button type="button" className="cx-icon-btn cx-icon-btn--danger" disabled={!canRemove} onClick={() => onRemove(index)} aria-label={`Remove ${label}`}>
      <FiTrash2 aria-hidden />
    </button>
  </div>
);

const useList = (path) => {
  const { draft, set } = useDraftCtx();
  const list = getIn(draft, path) || [];
  return {
    list,
    move: (i, d) => {
      const next = [...list];
      const j = i + d;
      if (j < 0 || j >= next.length) return;
      [next[i], next[j]] = [next[j], next[i]];
      set(path, next);
    },
    remove: (i) => set(path, list.filter((_, k) => k !== i)),
    add: (item) => set(path, [...list, item]),
  };
};

/* ---------------------------------- view ---------------------------------- */

const FixitContent = () => {
  const loaded = useFixit(() => fixit.content(), []);
  const [tab, setTab] = useState("plans");
  const [drafts, setDrafts] = useState({});
  const [saved, setSaved] = useState({});
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [meta, setMeta] = useState({});

  useEffect(() => {
    if (!loaded.data) return;
    setSaved(loaded.data.content);
    setDrafts(structuredClone(loaded.data.content));
    setMeta(loaded.data.meta || {});
  }, [loaded.data]);

  // Site copy and Legal pages are built from the server's map of every field
  // (labels, hints, limits) and its starting copy. An older server sends
  // neither, and those tabs fall back to the plain field-by-field editor.
  const copyMap = loaded.data?.copy;
  const defaults = loaded.data?.defaults || {};
  // Hide a tab whose content the server doesn't serve yet.
  const tabs = loaded.data ? TABS.filter((t) => t.key in (loaded.data.content || {})) : TABS;

  const key = TABS.find((t) => t.id === tab).key;
  const draft = drafts[key];
  const dirty = useMemo(() => JSON.stringify(drafts[key]) !== JSON.stringify(saved[key]), [drafts, saved, key]);
  const anyDirty = useMemo(() => Object.keys(saved).some((k) => JSON.stringify(drafts[k]) !== JSON.stringify(saved[k])), [drafts, saved]);

  // Leaving with unpublished changes asks first.
  useEffect(() => {
    if (!anyDirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [anyDirty]);

  const ctx = useMemo(
    () => ({
      draft,
      set: (path, value) => {
        setDrafts((d) => ({ ...d, [key]: setIn(d[key], path, value) }));
        setStatus(null);
      },
      errorAt: (path) => errors[key]?.[path],
      errorsUnder: (path) =>
        Object.entries(errors[key] || {})
          .filter(([p]) => p.startsWith(`${path}.`))
          .map(([, m]) => m),
    }),
    [draft, key, errors],
  );

  const publish = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const published = await fixit.publish(key, drafts[key]);
      setSaved((s) => ({ ...s, [key]: published }));
      setDrafts((d) => ({ ...d, [key]: structuredClone(published) }));
      setErrors((e) => ({ ...e, [key]: {} }));
      setMeta((m) => ({ ...m, [key]: { saved: true, updatedAt: new Date().toISOString(), updatedBy: "you" } }));
      setStatus({ tone: "ok", text: "Published. The site and the app pick it up within a minute." });
    } catch (err) {
      setErrors((e) => ({ ...e, [key]: err.details || {} }));
      setStatus({
        tone: "error",
        text: err.details ? `${err.message}. Check the fields marked below.` : err.message,
      });
    } finally {
      setBusy(false);
    }
  };

  const discard = () => {
    setDrafts((d) => ({ ...d, [key]: structuredClone(saved[key]) }));
    setErrors((e) => ({ ...e, [key]: {} }));
    setStatus(null);
  };

  const m = meta[key];

  return (
    <div className="cx-stack">
      <PageHead
        eyebrow="Fix It San Antonio"
        title="Plans + content"
        sub="What you publish here shows on fixitsanantonio.com and in the app within a minute. No release needed."
      />

      <div className="cx-tabs" role="tablist" aria-label="What to edit">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "is-active" : ""} onClick={() => setTab(t.id)}>
            {t.label}
            {JSON.stringify(drafts[t.key]) !== JSON.stringify(saved[t.key]) && <span className="cx-dot cx-dot--dirty" aria-label="unpublished changes" />}
          </button>
        ))}
      </div>

      {loaded.loading ? (
        <section className="cx-card">
          <Skeleton rows={6} />
        </section>
      ) : loaded.error && !loaded.data ? (
        <ErrorNote error={loaded.error} onRetry={loaded.reload} />
      ) : !draft ? (
        <Empty title="Nothing to edit here." />
      ) : (
        <Draft.Provider value={ctx}>
          <section className="cx-card cx-editor" aria-label={TABS.find((t) => t.id === tab).label}>
            {tab === "plans" && <PlansEditor />}
            {tab === "checklist" && <ChecklistEditor />}
            {tab === "faq" && <FaqEditor />}
            {(tab === "landing" || tab === "legal") &&
              (copyMap?.schema?.[key] ? (
                <CopyEditor
                  key={key}
                  sections={copyMap.schema[key]}
                  saved={saved[key]}
                  defaults={defaults[key]}
                  tokens={copyMap.tokens}
                  formatting={key === "legal" ? copyMap.richTextHelp : null}
                  siteUrl={drafts.config?.links?.site}
                  errors={errors[key]}
                  onOpenTab={setTab}
                />
              ) : (
                <LandingEditor />
              ))}
            {tab === "scheduling" && <SchedulingEditor />}
            {tab === "business" && <BusinessEditor />}
            <OtherErrors errors={errors[key]} tab={tab} />
          </section>

          <div className="cx-savebar" role="region" aria-label="Publish">
            <div>
              {status ? (
                <p className={`cx-status cx-status--${status.tone}`} role="status">
                  {status.text}
                </p>
              ) : dirty ? (
                <p className="cx-status cx-status--dirty">Unpublished changes{key === "config" ? " (Scheduling and Business info publish together)" : ""}</p>
              ) : (
                <p className="cx-status">
                  {m?.saved ? `Published ${ago(m.updatedAt)}${m.updatedBy ? ` by ${m.updatedBy}` : ""}` : "Showing the built-in starting copy. Publish to make it yours."}
                </p>
              )}
              <History contentKey={key} />
            </div>
            <div className="cx-row-actions">
              <button type="button" className="cx-btn cx-btn--ghost" onClick={discard} disabled={!dirty || busy}>
                Discard
              </button>
              <button type="button" className="cx-btn cx-btn--primary" onClick={publish} disabled={!dirty || busy}>
                {busy ? "Publishing…" : "Publish"}
              </button>
            </div>
          </div>
        </Draft.Provider>
      )}
    </div>
  );
};

/** Scheduling and Business info publish together: point at the other tab's errors. */
const OtherErrors = ({ errors, tab }) => {
  if (tab !== "scheduling" && tab !== "business") return null;
  const elsewhere = Object.keys(errors || {}).some((p) => (tab === "scheduling" ? !p.startsWith("scheduling") : p.startsWith("scheduling")));
  if (!elsewhere) return null;
  return (
    <div className="cx-error cx-error--compact" role="alert">
      <p className="cx-error-title">{tab === "scheduling" ? "Business info" : "Scheduling"} has fields to fix before this can publish.</p>
    </div>
  );
};

const History = ({ contentKey }) => {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    setOpen(false);
    setRows(null);
  }, [contentKey]);
  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && !rows) {
      try {
        setRows(await fixit.history(contentKey));
      } catch (err) {
        setError(err);
      }
    }
  };
  return (
    <div className="cx-history">
      <button type="button" className="cx-link" onClick={toggle} aria-expanded={open}>
        {open ? "Hide earlier versions" : "Earlier versions"}
      </button>
      {open &&
        (error ? (
          <ErrorNote compact error={error} />
        ) : !rows ? (
          <Skeleton rows={2} />
        ) : rows.length === 0 ? (
          <p className="cx-muted">No earlier versions yet. Each publish keeps the one it replaced.</p>
        ) : (
          <ul className="cx-list">
            {rows.map((h) => (
              <li key={h.id}>
                <span>Replaced {dateTime(h.replacedAt)}</span>
                <span className="cx-muted">{h.replacedByName || "Admin"}</span>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
};

/* --------------------------------- editors -------------------------------- */

const PlansEditor = () => {
  const { draft, set } = useDraftCtx();
  return (
    <div className="cx-editor-body">
      <p className="cx-note">
        Essential is the only plan Stripe can charge right now, so it's the only one that can open for sign-ups. Its price here has
        to match its price in Stripe. Plus and Premier stay as Coming soon until they're priced in Stripe.
      </p>
      {draft.tiers.map((t, i) => (
        <fieldset key={t.id} className="cx-group">
          <legend>{t.name || t.id}</legend>
          <Switch
            checked={t.available}
            disabled={t.id !== "essential"}
            onChange={(v) => set(`tiers.${i}.available`, v)}
            label={t.available ? "Open for sign-ups" : "Coming soon"}
            hint={t.id !== "essential" ? "Opens once this plan has a price in Stripe." : "Turn off to pause new sign-ups. Current members keep their plan."}
          />
          <div className="cx-grid-3">
            <Text path={`tiers.${i}.name`} label="Name" maxLength={40} />
            <NumberField path={`tiers.${i}.priceMonthly`} label="Monthly price ($)" nullable decimal min={1} max={10000} step="0.01" />
            <NumberField path={`tiers.${i}.visitsPerYear`} label="Visits a year" nullable min={0} max={365} hint="Blank shows no limit line." />
          </div>
          <Text path={`tiers.${i}.blurb`} label="One line under the name" maxLength={160} />
          <Lines path={`tiers.${i}.features`} label="What's included" />
        </fieldset>
      ))}
      <fieldset className="cx-group">
        <legend>Shown with every plan</legend>
        <Lines path="includedInEvery" label="Included in every plan" rows={4} />
        <Text path="disclaimer" label="Fine print" multiline rows={2} maxLength={500} />
      </fieldset>
    </div>
  );
};

const ICONS = [
  { id: "drop", label: "Water drop" },
  { id: "roller", label: "Paint roller" },
  { id: "bolt", label: "Lightning bolt" },
  { id: "house", label: "House" },
  { id: "door", label: "Door" },
];

const ChecklistEditor = () => {
  const { draft, set, errorAt } = useDraftCtx();
  const cats = useList("categories");
  return (
    <div className="cx-editor-body">
      <div className="cx-grid-2">
        <Text path="title" label="Heading" maxLength={120} />
        <Text path="subtitle" label="Under the heading" maxLength={240} />
      </div>
      <div className="cx-grid-3">
        <NumberField path="threshold" label="A plan fits at" min={1} max={20} hint="How many checks before the site says a plan makes sense." />
        <Text path="metMessage" label="When it fits" maxLength={200} />
        <Text path="notMetMessage" label="When it doesn't yet" maxLength={200} hint="Keep {remaining} where the count goes." />
      </div>
      {errorAt("categories") && <p className="cx-field-error">{sentence(errorAt("categories"))}</p>}
      {cats.list.map((cat, ci) => (
        <fieldset key={cat.id} className="cx-group">
          <legend>{cat.name || "New category"}</legend>
          <RowTools index={ci} length={cats.list.length} onMove={cats.move} onRemove={cats.remove} label={cat.name || "category"} />
          <div className="cx-grid-2">
            <Text path={`categories.${ci}.name`} label="Category" maxLength={60} />
            <label className="cx-field">
              <span>Icon</span>
              <select value={cat.icon} onChange={(e) => set(`categories.${ci}.icon`, e.target.value)}>
                {ICONS.map((ic) => (
                  <option key={ic.id} value={ic.id}>
                    {ic.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Items ci={ci} />
        </fieldset>
      ))}
      <button
        type="button"
        className="cx-btn cx-btn--ghost"
        disabled={cats.list.length >= 12}
        onClick={() =>
          cats.add({
            id: slugify("category", draft.categories.map((c) => c.id)),
            name: "",
            icon: "house",
            items: [{ id: "item", label: "" }],
          })
        }
      >
        <FiPlus aria-hidden /> Add category
      </button>
      <p className="cx-foot">
        Removing an item takes it off the site and the app. Requests already sent for it keep their title.
      </p>
    </div>
  );
};

const Items = ({ ci }) => {
  const { draft, set, errorAt } = useDraftCtx();
  const items = useList(`categories.${ci}.items`);
  const taken = items.list.map((it) => it.id);
  return (
    <div className="cx-items">
      {errorAt(`categories.${ci}.items`) && <p className="cx-field-error">{sentence(errorAt(`categories.${ci}.items`))}</p>}
      {items.list.map((it, ii) => (
        <div key={`${it.id}-${ii}`} className="cx-item-row">
          <Text
            path={`categories.${ci}.items.${ii}.label`}
            label={`Item ${ii + 1}`}
            maxLength={120}
            onBlur={() => {
              // New items get a stable id from their first label. Existing ids
              // never change: requests point at them.
              if (it.id.startsWith("new-") && it.label.trim()) {
                set(`categories.${ci}.items.${ii}.id`, slugify(it.label, taken.filter((x) => x !== it.id)));
              }
            }}
          />
          <RowTools index={ii} length={items.list.length} onMove={items.move} onRemove={items.remove} label={it.label || "item"} />
        </div>
      ))}
      <button
        type="button"
        className="cx-btn cx-btn--quiet"
        disabled={items.list.length >= 20}
        onClick={() => items.add({ id: `new-${Date.now().toString(36)}`, label: "" })}
      >
        <FiPlus aria-hidden /> Add item to {draft.categories[ci].name || "this category"}
      </button>
    </div>
  );
};

const FaqEditor = () => {
  const faq = useList("items");
  return (
    <div className="cx-editor-body">
      {faq.list.length === 0 && <Empty title="No questions yet.">Add the questions people ask before they sign up.</Empty>}
      {faq.list.map((it, i) => (
        <fieldset key={i} className="cx-group">
          <legend>Question {i + 1}</legend>
          <RowTools index={i} length={faq.list.length} onMove={faq.move} onRemove={faq.remove} label={`question ${i + 1}`} />
          <Text path={`items.${i}.q`} label="Question" maxLength={200} />
          <Text path={`items.${i}.a`} label="Answer" multiline rows={3} maxLength={2000} />
        </fieldset>
      ))}
      <button type="button" className="cx-btn cx-btn--ghost" disabled={faq.list.length >= 30} onClick={() => faq.add({ q: "", a: "" })}>
        <FiPlus aria-hidden /> Add question
      </button>
    </div>
  );
};

/* -------------------------------- site copy -------------------------------- */

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const entryPath = (e) => e.list || e.path;
const tabLabel = (id) => TABS.find((t) => t.id === id)?.label || id;

/**
 * Every word on fixitsanantonio.com, one section at a time in page order. The
 * map of sections and fields comes from the server (fixit-server
 * src/content/copy.js), so a field added there shows up here with no release.
 */
const CopyEditor = ({ sections, saved, defaults, tokens, formatting, siteUrl, errors, onOpenTab }) => {
  const { draft, set } = useDraftCtx();
  const [active, setActive] = useState(sections[0]?.id);
  const section = sections.find((s) => s.id === active) || sections[0];

  const paths = (s) => s.fields.map(entryPath);
  const errorCount = (s) =>
    Object.keys(errors || {}).filter((p) => paths(s).some((x) => p === x || p.startsWith(`${x}.`))).length;
  const isDirty = (s) => paths(s).some((p) => !same(getIn(draft, p), getIn(saved, p)));
  const isStarting = (s) => paths(s).every((p) => same(getIn(draft, p), getIn(defaults, p)));

  // A refused publish opens the first section with something to fix.
  useEffect(() => {
    if (!errors || !Object.keys(errors).length) return;
    if (errorCount(section)) return;
    const first = sections.find((s) => errorCount(s));
    if (first) setActive(first.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errors]);

  const reset = () => paths(section).forEach((p) => set(p, structuredClone(getIn(defaults, p))));

  // Short fields sit two to a row; long text, photos and lists get the width.
  const rows = [];
  let pair = [];
  const flush = () => {
    if (pair.length) rows.push({ grid: pair });
    pair = [];
  };
  for (const e of section.fields) {
    if (!e.list && !e.multiline && e.kind !== "image" && e.max <= 40) pair.push(e);
    else {
      flush();
      rows.push(e);
    }
  }
  flush();

  return (
    <div className="cx-copy">
      <nav className="cx-copy-nav" aria-label="Sections">
        {sections.map((s) => {
          const n = errorCount(s);
          return (
            <button key={s.id} type="button" aria-current={s.id === section.id ? "true" : undefined} onClick={() => setActive(s.id)}>
              <span>{s.label}</span>
              {n > 0 ? (
                <span className="cx-copy-err" aria-label={`${n} to fix`}>
                  {n}
                </span>
              ) : (
                isDirty(s) && <span className="cx-dot cx-dot--dirty" aria-label="unpublished changes" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="cx-copy-main">
        <header className="cx-copy-head">
          <div>
            <h2>{section.label}</h2>
            <p>{section.where}</p>
          </div>
          <div className="cx-row-actions">
            {siteUrl && section.view && (
              <a className="cx-btn cx-btn--quiet" href={`${siteUrl.replace(/\/+$/, "")}${section.view}`} target="_blank" rel="noopener noreferrer">
                View on site <FiExternalLink aria-hidden />
              </a>
            )}
            <button type="button" className="cx-btn cx-btn--ghost" disabled={isStarting(section)} onClick={reset}>
              Use starting copy
            </button>
          </div>
        </header>

        {section.note && (
          <p className="cx-note">
            {section.note.text}{" "}
            <button type="button" className="cx-link" onClick={() => onOpenTab(section.note.tab)}>
              Open {tabLabel(section.note.tab)}
            </button>
          </p>
        )}

        {formatting && (
          <details className="cx-copy-help" open>
            <summary>Formatting the section text</summary>
            <ul>
              {formatting.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </details>
        )}

        {rows.map((row, i) =>
          row.grid ? (
            <div className="cx-grid-2" key={`g${i}`}>
              {row.grid.map((e) => (
                <CopyText key={e.path} path={e.path} field={e} def={getIn(defaults, e.path)} siteUrl={siteUrl} />
              ))}
            </div>
          ) : row.list ? (
            <CopyList key={row.list} entry={row} defaults={defaults} siteUrl={siteUrl} />
          ) : (
            <CopyText key={row.path} path={row.path} field={row} def={getIn(defaults, row.path)} siteUrl={siteUrl} />
          ),
        )}

        {tokens?.length > 0 && (
          <details className="cx-copy-help">
            <summary>Words in {"{braces}"} fill in by themselves</summary>
            <p>Type them as shown. They're replaced with the live value wherever the copy appears.</p>
            <dl>
              {tokens.map((t) => (
                <div key={t.token}>
                  <dt>
                    <code>{t.token}</code>
                  </dt>
                  <dd>{t.means}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </div>
    </div>
  );
};

const resolveImage = (value, siteUrl) =>
  value?.startsWith("/") && siteUrl ? `${siteUrl.replace(/\/+$/, "")}${value}` : value;

/** One line or block of copy, with its count and a way back to the starting copy. */
const CopyText = ({ path, field, def, siteUrl }) => {
  const { draft, set, errorAt } = useDraftCtx();
  const value = getIn(draft, path) ?? "";
  const err = errorAt(path);
  const id = `copy-${path}`;
  const near = value.length > field.max * 0.9;
  const changed = typeof def === "string" && value !== def;
  return (
    <div className={`cx-field ${err ? "has-error" : ""}`}>
      <div className="cx-copy-label">
        <label htmlFor={id}>
          {field.label}
          {field.optional && <em> · optional</em>}
        </label>
        <span className={`cx-copy-count ${near ? "is-near" : ""}`} aria-hidden>
          {value.length}/{field.max}
        </span>
      </div>
      {field.multiline ? (
        <textarea
          id={id}
          rows={field.kind === "rich" ? 8 : 3}
          value={value}
          maxLength={field.max}
          aria-invalid={!!err}
          onChange={(e) => set(path, e.target.value)}
        />
      ) : (
        <input id={id} type="text" value={value} maxLength={field.max} aria-invalid={!!err} onChange={(e) => set(path, e.target.value)} />
      )}
      {field.kind === "image" && value && <img className="cx-copy-thumb" src={resolveImage(value, siteUrl)} alt="" loading="lazy" />}
      {err ? <small className="cx-field-error">{sentence(err)}</small> : field.hint && <small>{field.hint}</small>}
      {changed && (
        <button type="button" className="cx-link cx-copy-revert" onClick={() => set(path, def)}>
          Use starting copy
        </button>
      )}
    </div>
  );
};

/** Steps, crew photos, legal sections: add, reorder, remove within limits. */
const CopyList = ({ entry, defaults, siteUrl }) => {
  const { errorAt } = useDraftCtx();
  const l = useList(entry.list);
  const noun = entry.item.toLowerCase();
  return (
    <div className="cx-items">
      <p className="cx-sublabel">{entry.label}</p>
      {errorAt(entry.list) && <p className="cx-field-error">{sentence(errorAt(entry.list))}</p>}
      {l.list.map((item, i) => (
        <fieldset key={i} className="cx-group">
          <legend>
            {entry.item} {i + 1}
          </legend>
          <RowTools
            index={i}
            length={l.list.length}
            onMove={l.move}
            onRemove={l.remove}
            canRemove={l.list.length > entry.min}
            label={`${noun} ${i + 1}`}
          />
          {entry.fields.map((fd) => (
            <CopyText
              key={fd.key}
              path={`${entry.list}.${i}.${fd.key}`}
              field={fd}
              def={getIn(defaults, `${entry.list}.${i}.${fd.key}`)}
              siteUrl={siteUrl}
            />
          ))}
        </fieldset>
      ))}
      {l.list.length < entry.max && (
        <button type="button" className="cx-btn cx-btn--ghost" onClick={() => l.add(structuredClone(entry.blank))}>
          <FiPlus aria-hidden /> Add {noun}
        </button>
      )}
    </div>
  );
};

/** Landing copy is free-form text in nested groups; edit whatever is there. */
const LandingEditor = () => {
  const { draft } = useDraftCtx();
  return (
    <div className="cx-editor-body">
      {Object.entries(draft).map(([k, v]) => (
        <fieldset key={k} className="cx-group">
          <legend>{humanize(k)}</legend>
          <Tree path={k} node={v} />
        </fieldset>
      ))}
    </div>
  );
};

const Tree = ({ path, node }) => {
  if (typeof node === "string") {
    const last = path.split(".").pop();
    return <Text path={path} label={/^\d+$/.test(last) ? `Line ${Number(last) + 1}` : humanize(last)} multiline={node.length > 70} rows={2} maxLength={1000} />;
  }
  if (Array.isArray(node)) {
    return (
      <div className="cx-items">
        {node.map((x, i) => (
          <div key={i} className="cx-subgroup">
            <p className="cx-sublabel">
              {humanize(path.split(".").pop()).replace(/s$/, "")} {i + 1}
            </p>
            <Tree path={`${path}.${i}`} node={x} />
          </div>
        ))}
      </div>
    );
  }
  if (node && typeof node === "object") {
    return Object.entries(node).map(([k, v]) => <Tree key={k} path={`${path}.${k}`} node={v} />);
  }
  return null;
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ZONES = ["America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/New_York"];

const SchedulingEditor = () => {
  const { draft, set, errorAt } = useDraftCtx();
  const s = draft.scheduling;
  const wins = useList("scheduling.windows");
  const toggleDay = (d) =>
    set(
      "scheduling.workDays",
      s.workDays.includes(d) ? s.workDays.filter((x) => x !== d) : [...s.workDays, d].sort((a, b) => a - b),
    );
  return (
    <div className="cx-editor-body">
      <p className="cx-note">These are the days and visit windows you offer when booking. Visits already booked keep their time.</p>
      <div className="cx-grid-2">
        <label className={`cx-field ${errorAt("scheduling.timezone") ? "has-error" : ""}`}>
          <span>Time zone</span>
          <select value={s.timezone} onChange={(e) => set("scheduling.timezone", e.target.value)}>
            {[...new Set([s.timezone, ...ZONES])].map((z) => (
              <option key={z} value={z}>
                {z.replace("America/", "").replace("_", " ")} ({z})
              </option>
            ))}
          </select>
          {errorAt("scheduling.timezone") && <small className="cx-field-error">{sentence(errorAt("scheduling.timezone"))}</small>}
        </label>
        <NumberField path="scheduling.daysAhead" label="Book up to (days ahead)" min={1} max={60} />
      </div>
      <fieldset className="cx-field">
        <legend>Work days</legend>
        <div className="cx-chips">
          {DAYS.map((d, i) => (
            <button key={d} type="button" aria-pressed={s.workDays.includes(i)} onClick={() => toggleDay(i)}>
              {d}
            </button>
          ))}
        </div>
        {errorAt("scheduling.workDays") && <small className="cx-field-error">{sentence(errorAt("scheduling.workDays"))}</small>}
      </fieldset>
      <fieldset className="cx-group">
        <legend>Visit windows</legend>
        {errorAt("scheduling.windows") && <p className="cx-field-error">{sentence(errorAt("scheduling.windows"))}</p>}
        {wins.list.map((w, i) => (
          <div key={w.id} className="cx-item-row">
            <div className="cx-grid-3">
              <Text path={`scheduling.windows.${i}.label`} label="Shown as" maxLength={40} />
              <Text path={`scheduling.windows.${i}.start`} label="Starts" type="time" />
              <Text path={`scheduling.windows.${i}.end`} label="Ends" type="time" />
            </div>
            <RowTools index={i} length={wins.list.length} onMove={wins.move} onRemove={wins.remove} label={w.label || "window"} />
          </div>
        ))}
        <button
          type="button"
          className="cx-btn cx-btn--quiet"
          disabled={wins.list.length >= 8}
          onClick={() => wins.add({ id: slugify(`w-${Date.now().toString(36)}`, s.windows.map((x) => x.id)), label: "", start: "", end: "" })}
        >
          <FiPlus aria-hidden /> Add window
        </button>
      </fieldset>
    </div>
  );
};

const LINKS = [
  { key: "site", label: "Fix It site" },
  { key: "terms", label: "Terms" },
  { key: "privacy", label: "Privacy policy" },
  { key: "deleteAccount", label: "Delete account page" },
  { key: "xtm", label: "XTM Construction site" },
  { key: "appStore", label: "App Store listing", hint: "Leave blank until the app is live. The site shows the download button once set." },
  { key: "playStore", label: "Google Play listing", hint: "Leave blank until the app is live." },
];

const FEATURES = [
  { key: "crewMode", label: "Crew mode in the app", hint: "Lets crew see and complete their jobs." },
  { key: "reopenUnderGuarantee", label: "Reopen under guarantee", hint: "Members can reopen a finished visit inside the guarantee." },
  { key: "barcodeScan", label: "Barcode scan for materials", hint: "Crew scan parts into the visit report." },
];

const BusinessEditor = () => {
  const { draft, set } = useDraftCtx();
  const a = draft.announcement;
  return (
    <div className="cx-editor-body">
      <fieldset className="cx-group">
        <legend>Business</legend>
        <div className="cx-grid-2">
          <Text path="brandName" label="Brand name" maxLength={60} />
          <Text path="operatedBy" label="Operated by" maxLength={80} />
          <Text path="support.phone" label="Support phone" type="tel" maxLength={40} />
          <Text path="support.email" label="Support email" type="email" />
          <NumberField path="guaranteeDays" label="Workmanship guarantee (days)" min={0} max={3650} />
        </div>
      </fieldset>

      <fieldset className="cx-group">
        <legend>Announcement banner</legend>
        <Switch
          checked={!!a}
          onChange={(on) => set("announcement", on ? { text: "", tone: "info", url: null } : null)}
          label={a ? "Showing on the site and in the app" : "Off"}
        />
        {a && (
          <>
            <Text path="announcement.text" label="Message" maxLength={240} />
            <div className="cx-grid-2">
              <label className="cx-field">
                <span>Style</span>
                <select value={a.tone || "info"} onChange={(e) => set("announcement.tone", e.target.value)}>
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                </select>
              </label>
              <Text path="announcement.url" label="Link (optional)" type="url" nullable placeholder="https://" />
            </div>
          </>
        )}
      </fieldset>

      <fieldset className="cx-group">
        <legend>Links</legend>
        <div className="cx-grid-2">
          {LINKS.map((l) => (
            <Text key={l.key} path={`links.${l.key}`} label={l.label} hint={l.hint} type="url" nullable placeholder="https://" />
          ))}
        </div>
      </fieldset>

      <fieldset className="cx-group">
        <legend>App features</legend>
        {FEATURES.map((f) => (
          <Switch key={f.key} checked={draft.features?.[f.key]} onChange={(v) => set(`features.${f.key}`, v)} label={f.label} hint={f.hint} />
        ))}
        <Text path="minAppVersion" label="Oldest app version allowed" hint="Older versions are asked to update. Looks like 1.0.0." maxLength={20} />
      </fieldset>
    </div>
  );
};

export default FixitContent;
