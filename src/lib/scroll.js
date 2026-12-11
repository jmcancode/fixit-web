/**
 * Moving the page to a homepage section. Same approach as xtm-construction.com
 * (xtmcon-web/src/lib/scroll.js):
 *
 *  1. Lenis owns the window scroll position (src/App.jsx). Calling the native
 *     API underneath it makes the two fight, so when Lenis is running we ask
 *     Lenis, and fall back to the native call when it is not (reduced motion,
 *     the prerenderer).
 *  2. The header is `position: fixed`, so the offset is read from the live bar,
 *     which shrinks once the page is scrolled.
 */

let lenis = null;

export const registerLenis = (instance) => {
  lenis = instance;
};

export const unregisterLenis = (instance) => {
  if (lenis === instance) lenis = null;
};

const headerOffset = () => {
  // `.nav-inner`, not `.nav`: the header also holds the open mobile menu.
  const bar = document.querySelector(".nav-inner");
  if (bar) return bar.getBoundingClientRect().bottom + 12;
  const nav = document.querySelector(".nav");
  return (nav?.getBoundingClientRect().height ?? 0) + 12;
};

/** @returns {boolean} whether the section existed and was scrolled to. */
export const scrollToSection = (id, { immediate = false } = {}) => {
  const el = document.getElementById(id);
  if (!el) return false;

  const offset = -headerOffset();

  if (lenis) {
    lenis.resize();
    lenis.scrollTo(el, { offset, immediate });
    return true;
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const top = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior: immediate || reduced ? "instant" : "smooth" });
  return true;
};

export const scrollToTop = () => {
  if (lenis) lenis.scrollTo(0, { immediate: true });
  window.scrollTo({ top: 0, behavior: "instant" });
};

/**
 * Scroll to a section on a page that has only just mounted. The page keeps
 * growing for a beat after React commits (images, fonts), so re-aim on every
 * resize until it settles, and hand control back the moment the visitor
 * touches anything.
 *
 * @returns {() => void} a cancel function, for an effect cleanup.
 */
export const scrollToSectionWhenReady = (id, { maxMs = 3000 } = {}) => {
  const TAKEOVER = ["wheel", "touchstart", "keydown", "pointerdown"];

  let cancelled = false;
  let frame = 0;
  let deadline = 0;
  let observer = null;

  const stop = () => {
    if (cancelled) return;
    cancelled = true;
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    observer?.disconnect();
    for (const evt of TAKEOVER) window.removeEventListener(evt, stop);
  };

  for (const evt of TAKEOVER) {
    window.addEventListener(evt, stop, { passive: true, once: true });
  }

  const aim = () => {
    if (cancelled) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => scrollToSection(id, { immediate: true }));
  };

  if (typeof ResizeObserver === "function") {
    observer = new ResizeObserver(aim);
    observer.observe(document.body);
  }

  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(aim);
  });

  deadline = setTimeout(stop, maxMs);

  return stop;
};
