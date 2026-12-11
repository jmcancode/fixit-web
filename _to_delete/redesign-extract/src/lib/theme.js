/**
 * Light and dark themes. Same file as xtm-construction.com
 * (xtmcon-web/src/lib/theme.js), so the toggle behaves the same on both sites.
 *
 * The theme lives on <html data-theme="light|dark">. The inline script at the
 * top of index.html sets it before first paint from the visitor's saved
 * choice, so a returning dark-mode visitor never sees the light page flash.
 * Everyone else starts on light, whatever their operating system prefers.
 */
import { useSyncExternalStore } from "react";

export const THEME_KEY = "xtm-theme";
const DEFAULT_THEME = "light";

// Browser chrome (mobile address bar) per theme. Keep in step with --bg in
// src/styles/index.css and the inline script in index.html.
const CHROME = { light: "#f5f4f0", dark: "#0b0d10" };

const html = () => document.documentElement;

const normalise = (value) => (value === "dark" ? "dark" : "light");

export const getTheme = () =>
  typeof document === "undefined" ? DEFAULT_THEME : normalise(html().dataset.theme);

const listeners = new Set();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const apply = (theme) => {
  html().dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", CHROME[theme]);
  listeners.forEach((listener) => listener());
};

const persist = (theme) => {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage blocked (private mode, strict settings). The switch still works
    // for this visit; it just will not be remembered.
  }
};

/**
 * Switch theme. Given the point the visitor clicked, browsers with View
 * Transitions reveal the new theme as a circle growing out of that point.
 * Everyone else, and anyone who asked their OS for reduced motion, gets an
 * instant swap.
 */
export const setTheme = (theme, origin) => {
  const next = normalise(theme);
  if (next === getTheme()) return;
  persist(next);

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!origin || reduced || typeof document.startViewTransition !== "function") {
    apply(next);
    return;
  }

  const { x, y } = origin;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  html().classList.add("theme-switching");
  const transition = document.startViewTransition(() => apply(next));

  transition.ready
    .then(() => {
      html().animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 560,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {});

  transition.finished.finally(() => html().classList.remove("theme-switching"));
};

export const toggleTheme = (origin) =>
  setTheme(getTheme() === "dark" ? "light" : "dark", origin);

// A change made in another tab: follow it, so two open tabs never disagree.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === THEME_KEY) apply(normalise(event.newValue));
  });
}

export const useTheme = () =>
  useSyncExternalStore(subscribe, getTheme, () => DEFAULT_THEME);
