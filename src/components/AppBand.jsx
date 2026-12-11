import { useCopy } from '../lib/copy.js';
import appIcon from '../assets/stores/app-icon.webp';
import appStoreBadge from '../assets/stores/app-store-badge.svg';
import googlePlayBadge from '../assets/stores/google-play-badge.svg';

/**
 * "Get the app", first thing in the footer. The store links are set in the XTM
 * admin's Plans + content > Mobile app; a store with no link shows no badge,
 * and with neither the card stays hidden. The heading and line are Site copy >
 * Footer.
 */
export default function AppBand() {
  const { t, copy, content } = useCopy();
  const { appStore, playStore } = content.config.links;
  if (!appStore && !playStore) return null;
  const footer = copy?.footer || {};

  return (
    <div className="container">
      <section className="footer-app" aria-labelledby="footer-app-title">
        <img className="footer-app-icon" src={appIcon} alt="" width="72" height="72" loading="lazy" decoding="async" />
        <div className="footer-app-copy">
          <h2 id="footer-app-title" className="footer-app-title">
            {t(footer.appTitle || 'Get the app')}
          </h2>
          <p>{t(footer.appBody || 'Request a fix, follow each visit and manage your plan from your phone.')}</p>
        </div>
        <div className="store-badges">
          {appStore && (
            <a className="store-badge" href={appStore} target="_blank" rel="noopener noreferrer">
              <img src={appStoreBadge} alt="Download on the App Store" width="144" height="48" loading="lazy" decoding="async" />
            </a>
          )}
          {playStore && (
            <a className="store-badge" href={playStore} target="_blank" rel="noopener noreferrer">
              <img src={googlePlayBadge} alt="Get it on Google Play" width="162" height="48" loading="lazy" decoding="async" />
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
