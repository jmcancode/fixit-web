import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Navigation from './Navigation.jsx';
import Footer from './Footer.jsx';
import Seo from './Seo.jsx';
import {
  registerLenis,
  unregisterLenis,
  scrollToSectionWhenReady,
  scrollToTop,
} from '../lib/scroll.js';
import { listenToWorker } from '../lib/webPush.js';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();

  // A push clicked while the site is open: go to what it's about, no reload.
  useEffect(() => listenToWorker({ onOpen: (url) => navigate(url) }), [navigate]);

  // Smooth scroll, same engine and settings as xtm-construction.com. Skipped for
  // anyone who asked the OS for reduced motion. Loaded after mount so it never
  // runs during prerendering.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    let lenis = null;
    let rafId = 0;
    let cancelled = false;

    import('lenis').then(({ default: Lenis }) => {
      if (cancelled) return;
      lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.4,
      });
      const raf = (time) => {
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
      registerLenis(lenis);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (lenis) {
        unregisterLenis(lenis);
        lenis.destroy();
      }
    };
  }, []);

  // Where a route change should leave the page: the top, unless a section link
  // from another page asked for a section (location state) or the visitor
  // arrived on a "/#plans" style URL.
  useEffect(() => {
    const target =
      location.state?.scrollTo ||
      (location.pathname === '/' && location.hash ? location.hash.slice(1) : null);

    if (!target) {
      scrollToTop();
      return undefined;
    }
    return scrollToSectionWhenReady(target);
  }, [location.pathname, location.hash, location.state]);

  return (
    <div className="app-shell">
      <Seo />
      <Navigation />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
