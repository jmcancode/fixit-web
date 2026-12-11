import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import SectionLink from './SectionLink.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import Icon from './Icon.jsx';
import { useCopy } from '../lib/copy.js';
import { telHref } from '../lib/format.js';
import { EASE } from '../lib/motion.jsx';
import { memberHint } from '../lib/firebase.js';
import logo from '../assets/logo/logo-nav.webp';
import '../styles/NavBar.css';

// Four anchors and one action, in page order. Labels are Site copy > Header.
const LINKS = [
  { hash: '#how', key: 'howLink' },
  { hash: '#covered', key: 'coveredLink' },
  { hash: '#plans', key: 'plansLink' },
  { hash: '#faq', key: 'faqLink' },
];

// xtm-construction.com's header: floats over the hero photo, turns to glass and
// shrinks once the page scrolls.
export default function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // "Sign in" until this browser has signed in once; read after mount so the
  // prerendered header and the first client render match.
  const [member, setMember] = useState(false);
  const { pathname } = useLocation();
  const { t, copy, content } = useCopy();
  const { config } = content;
  const phone = config.support.phone;
  const nav = copy.nav;
  const cta = t(copy.hero.primaryCta);
  const banner = config.announcement;

  // Over the hero photograph (dark in both themes) the bar borrows the dark
  // palette until it has a background of its own.
  const overHero = pathname === '/' && !scrolled && !open;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sync = () => setMember(memberHint());
    sync();
    window.addEventListener('fixit-member', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('fixit-member', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const accountLabel = t(member ? copy.account.navAccount : copy.account.navSignIn);

  // Close the menu on navigation and on Escape.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const headerClass = ['nav', scrolled && 'is-scrolled', open && 'is-open', overHero && 'theme-dark']
    .filter(Boolean)
    .join(' ');

  const close = () => setOpen(false);

  return (
    <header className={headerClass}>
      {banner?.text && (
        <p className={`announce announce--${banner.tone || 'info'}`} role="status">
          {banner.url ? <a href={banner.url}>{banner.text}</a> : banner.text}
        </p>
      )}

      <div className="nav-inner container">
        <Link to="/" className="nav-brand" aria-label={`${config.brandName}, home`}>
          <img className="nav-logo" src={logo} alt="" width="136" height="107" />
          <span className="nav-divider" aria-hidden="true" />
          <span className="nav-label">{t(nav.label)}</span>
        </Link>

        <nav className="nav-links" aria-label="Primary">
          {LINKS.map((l) => (
            <SectionLink key={l.hash} hash={l.hash} className="nav-link">
              <span>{t(nav[l.key])}</span>
            </SectionLink>
          ))}
        </nav>

        <div className="nav-actions">
          <ThemeToggle />
          <div className="nav-end">
            <Link
              to="/account"
              className="nav-link nav-account"
              aria-current={pathname === '/account' ? 'page' : undefined}
            >
              <span>{accountLabel}</span>
            </Link>
            <a href={telHref(phone)} className="nav-ghost">
              {phone}
            </a>
            <SectionLink hash="#check" className="nav-cta">
              {cta}
              <Icon name="arrow" size={14} />
            </SectionLink>
          </div>
          <button
            type="button"
            className={`nav-burger ${open ? 'is-open' : ''}`}
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={open}
            aria-controls="nav-mobile"
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      {/* Drops out of the bar and goes back the way it came. */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="nav-mobile"
            className="nav-mobile"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            {LINKS.map((l) => (
              <SectionLink key={l.hash} hash={l.hash} className="nav-mobile-link" onClick={close}>
                {t(nav[l.key])}
              </SectionLink>
            ))}
            <Link to="/account" className="nav-mobile-link" onClick={close}>
              {accountLabel}
            </Link>
            <a href={telHref(phone)} className="nav-mobile-link">
              {t(nav.callLabel)}
            </a>
            <SectionLink hash="#check" className="nav-cta nav-cta-mobile" onClick={close}>
              {cta}
              <Icon name="arrow" size={14} />
            </SectionLink>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
