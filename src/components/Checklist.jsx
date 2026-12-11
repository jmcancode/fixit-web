import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SectionLink from './SectionLink.jsx';
import Icon from './Icon.jsx';
import { useCopy } from '../lib/copy.js';
import { SPRING } from '../lib/motion.jsx';
import { formatPrice } from '../lib/format.js';
import '../styles/checklist.css';

// Other parts of the page (the "What's covered" cards) open a category here by
// dispatching this event with the category id.
export const PICK_CATEGORY = 'fixit:pick-category';

// The owner's eligibility checklist, laid out like XTM's quote wizard: category
// tabs on a progress track, tiles to tick, a meter toward the threshold.
// Only items that keep coming back count toward a plan; a one-time fix is
// tagged and gets a note that it's quoted for the first visit. Categories,
// items, kinds, estimates, the threshold and the messages all come from
// fixitContent/checklist, so the owner can change them without a deploy.
// Nothing ticked here leaves the browser.
export default function Checklist() {
  const { t, copy, content } = useCopy();
  const { checklist, plans } = content;
  const categories = useMemo(() => checklist.categories || [], [checklist.categories]);
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState(1);
  const [checked, setChecked] = useState(() => new Set());
  const tabRefs = useRef([]);

  const index = Math.min(active, categories.length - 1);
  const current = categories[index];
  const tally = useMemo(() => tallyChecked(categories, checked), [categories, checked]);
  const total = tally.yearly;
  const threshold = checklist.threshold || 3;
  const met = total >= threshold;
  const message = met
    ? t(checklist.metMessage)
    : t(checklist.notMetMessage, { remaining: String(threshold - total) });
  const notes = [
    tally.once > 0 && checklist.onceMessage ? t(checklist.onceMessage) : null,
    tally.estimate > 0 && checklist.valueMessage
      ? t(checklist.valueMessage, { total: formatPrice(tally.estimate, plans.currency) })
      : null,
  ].filter(Boolean);

  const select = useCallback(
    (i, focus = false) => {
      const next = (i + categories.length) % categories.length;
      setDir(next >= index ? 1 : -1);
      setActive(next);
      if (focus) tabRefs.current[next]?.focus();
    },
    [categories.length, index],
  );

  useEffect(() => {
    const onPick = (e) => {
      const i = categories.findIndex((c) => c.id === e.detail);
      if (i >= 0) select(i);
    };
    window.addEventListener(PICK_CATEGORY, onPick);
    return () => window.removeEventListener(PICK_CATEGORY, onPick);
  }, [categories, select]);

  const key = (categoryId, itemId) => `${categoryId}.${itemId}`;
  const toggle = (k) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const countIn = (category) =>
    category.items.filter((i) => checked.has(key(category.id, i.id))).length;

  // Arrow keys move between tabs, as the WAI tabs pattern expects.
  const onTabKey = (e) => {
    if (e.key === 'ArrowRight') select(index + 1, true);
    else if (e.key === 'ArrowLeft') select(index - 1, true);
    else if (e.key === 'Home') select(0, true);
    else if (e.key === 'End') select(categories.length - 1, true);
    else return;
    e.preventDefault();
  };

  // Hold the panel at the height of the longest category, so the meter stays
  // put between tabs without stretching the tiles of shorter ones.
  const most = Math.max(1, ...categories.map((c) => c.items.length));

  if (!current) return null;

  return (
    <div className="chk" style={{ '--chk-rows': Math.ceil(most / 2), '--chk-rows-1': most }}>
      <h2 className="hero-form-title">{t(checklist.title)}</h2>
      <p className="hero-form-sub">{t(checklist.subtitle)}</p>

      <div className="chk-tabs" role="tablist" aria-label="Categories" onKeyDown={onTabKey}>
        {categories.map((c, i) => {
          const n = countIn(c);
          const on = i === index;
          return (
            <button
              key={c.id}
              ref={(el) => (tabRefs.current[i] = el)}
              type="button"
              role="tab"
              id={`chk-tab-${c.id}`}
              aria-selected={on}
              aria-controls="chk-panel"
              tabIndex={on ? 0 : -1}
              className={`chk-tab ${on ? 'is-current' : ''}`}
              onClick={() => select(i)}
            >
              <span className="chk-tab-icon">
                <Icon name={c.icon} size={17} strokeWidth={1.9} />
                <AnimatePresence initial={false}>
                  {n > 0 && (
                    <motion.span
                      className="chk-tab-count"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={SPRING}
                    >
                      {n}
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
              <span className="chk-tab-label">{c.name}</span>
              {on && <motion.span className="chk-tab-bar" layoutId="chk-tab-bar" transition={SPRING} />}
            </button>
          );
        })}
      </div>

      <p className="chk-current" aria-hidden="true">
        {current.name}
      </p>

      {/* Panels slide in the direction of travel and leave the way they came. */}
      <div className="chk-viewport">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={current.id}
            id="chk-panel"
            role="tabpanel"
            aria-labelledby={`chk-tab-${current.id}`}
            className="chk-items"
            custom={dir}
            variants={{
              enter: (d) => ({ x: d * 36, opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (d) => ({ x: d * -36, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            {current.items.map((item) => {
              const k = key(current.id, item.id);
              const on = checked.has(k);
              const once = item.kind === 'once';
              return (
                <button
                  key={k}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  className={`chk-item ${on ? 'is-on' : ''}`}
                  onClick={() => toggle(k)}
                >
                  <span className="chk-box" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="none">
                      <motion.path
                        d="M5 12.5l4.5 4.5L19 7.5"
                        stroke="currentColor"
                        strokeWidth="3.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={false}
                        animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
                        transition={SPRING}
                      />
                    </svg>
                  </span>
                  <span className="chk-label">
                    {item.label}
                    {once && checklist.onceTag && <span className="chk-tag">{t(checklist.onceTag)}</span>}
                  </span>
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={`chk-meter ${met ? 'is-met' : ''}`}>
        <div className="chk-meter-row">
          <span className="chk-count">
            <span className="chk-count-num">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={total}
                  initial={{ y: '90%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: '-90%', opacity: 0 }}
                  transition={SPRING}
                >
                  {total}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="chk-count-label">{t(copy.checklistCard.countLabel)}</span>
          </span>
          <p className="chk-msg" aria-live="polite">
            {message}
          </p>
        </div>
        <div className="chk-track" aria-hidden="true">
          <motion.span
            className="chk-track-fill"
            style={{ originX: 0 }}
            initial={false}
            animate={{ scaleX: Math.min(total / threshold, 1) }}
            transition={SPRING}
          />
        </div>
        {notes.length > 0 && (
          <div className="chk-notes" aria-live="polite">
            {notes.map((n) => (
              <p key={n}>{n}</p>
            ))}
          </div>
        )}
      </div>

      <SectionLink hash="#plans" className="btn btn--primary btn--block btn--square chk-cta">
        {t(copy.checklistCard.cta)}
        <Icon name="arrow" size={14} />
      </SectionLink>
    </div>
  );
}

/**
 * What the ticks add up to: yearly items count toward a plan (an item with no
 * kind, from older content, is yearly), one-time fixes are counted apart, and
 * the estimates of ticked yearly items are summed for the value line.
 */
export function tallyChecked(categories, checked) {
  let yearly = 0;
  let once = 0;
  let estimate = 0;
  for (const c of categories) {
    for (const i of c.items) {
      if (!checked.has(`${c.id}.${i.id}`)) continue;
      if (i.kind === 'once') once += 1;
      else {
        yearly += 1;
        if (typeof i.estimate === 'number') estimate += i.estimate;
      }
    }
  }
  return { yearly, once, estimate };
}
