import { useEffect, useState } from 'react';

// False during server rendering and on the very first client render, true after
// mount.
//
// This is what lets the site be prerendered safely. Every reveal animation
// starts from `opacity: 0`, so a server-rendered page would ship its content
// invisible — present in the DOM but hidden to anything that reads computed
// styles, and completely hidden to a visitor whose JavaScript fails to run.
//
// Gating the animation's initial state on this hook means the prerendered HTML
// contains fully visible content, hydration matches it exactly (the first client
// render also sees `false`), and animations switch on from the second render
// onward — so route transitions and scroll reveals still work normally.
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}

export default useHydrated;
