import { useId } from 'react';
import { toggleTheme, useTheme } from '../lib/theme.js';

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * Sun in light mode, moon in dark, the same drawing as xtm-construction.com:
 * the rays fold away, the disc grows, and a second circle slides in to bite out
 * the crescent. Which shape shows is decided in CSS from <html data-theme>, so
 * the icon is right on the very first paint.
 */
export default function ThemeToggle({ className = '' }) {
  const isDark = useTheme() === 'dark';
  const maskId = `tt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const handleClick = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    toggleTheme({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  return (
    <button
      type="button"
      className={`theme-toggle ${className}`.trim()}
      onClick={handleClick}
      aria-label="Dark theme"
      aria-pressed={isDark}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <svg className="tt-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
        <mask id={maskId}>
          <rect width="24" height="24" fill="#fff" />
          <circle className="tt-bite" cx="25" cy="3" r="7.5" fill="#000" />
        </mask>
        <g mask={`url(#${maskId})`}>
          <circle className="tt-core" cx="12" cy="12" r="5" fill="currentColor" />
        </g>
        <g className="tt-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {RAYS.map((deg) => (
            <line key={deg} x1="12" y1="1.8" x2="12" y2="3.6" transform={`rotate(${deg} 12 12)`} />
          ))}
        </g>
      </svg>
    </button>
  );
}
