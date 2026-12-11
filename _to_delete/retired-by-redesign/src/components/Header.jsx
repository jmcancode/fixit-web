import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTheme, setTheme } from '../lib/theme.js';
import { useHydrated } from '../lib/useHydrated.js';
import Button from './Button.jsx';
import Icon from './Icon.jsx';
import styles from './Header.module.css';

// Four anchors and one action (Hick's law). The anchors are absolute so they
// also work from /privacy and the other subpages.
const NAV = [
  { label: 'How it works', href: '/#how' },
  { label: "What's covered", href: '/#covered' },
  { label: 'Plans', href: '/#plans' },
  { label: 'FAQ', href: '/#faq' },
];

export default function Header() {
  const hydrated = useHydrated();
  // 'light' on the server and the first client render so hydration matches;
  // the real value (set in index.html before paint) is read after mount.
  const [theme, setThemeState] = useState('light');
  useEffect(() => {
    setThemeState(getTheme());
  }, []);

  const next = theme === 'dark' ? 'light' : 'dark';
  const toggle = () => {
    setTheme(next);
    setThemeState(next);
  };

  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <Link to="/" className={styles.brand} aria-label="Fix It San Antonio, home">
          <span className={styles.mark}>XTM</span>
          <span className={styles.divider} aria-hidden="true" />
          <span className={styles.label}>Home Plan</span>
        </Link>

        <nav className={styles.nav} aria-label="Main">
          {NAV.map((n) => (
            <a key={n.href} href={n.href}>
              {n.label}
            </a>
          ))}
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={toggle}
            aria-label={hydrated ? `Switch to ${next} mode` : 'Switch color mode'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <Button href="/#check" size="sm">
            Check my home
          </Button>
        </div>
      </div>
    </header>
  );
}
