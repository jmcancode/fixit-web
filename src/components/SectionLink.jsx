import { useLocation, useNavigate } from 'react-router-dom';
import { scrollToSection } from '../lib/scroll.js';

/**
 * A link to a homepage section that never reloads the page. Same component as
 * xtm-construction.com. Keeps a real href so it is crawlable and cmd-click
 * still opens a new tab, then handles the plain click in-app:
 *
 *   already on "/"  -> smooth-scroll to the section (through Lenis)
 *   anywhere else   -> navigate to "/" carrying the section in location state;
 *                      Layout scrolls once the page mounts
 */
export default function SectionLink({ hash, children, className, onClick, ...rest }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const id = hash.replace(/^#/, '');

  const handleClick = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onClick?.(event);

    if (pathname === '/') {
      scrollToSection(id);
      // Keep the URL shareable without a history entry per click.
      window.history.replaceState(window.history.state, '', `/#${id}`);
    } else {
      navigate('/', { state: { scrollTo: id } });
    }
  };

  return (
    <a href={`/#${id}`} className={className} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
