import { useCopy } from '../lib/copy.js';
import appIcon from '../assets/stores/app-icon.webp';
import appStoreBadge from '../assets/stores/app-store-badge.svg';
import googlePlayBadge from '../assets/stores/google-play-badge.svg';

/**
 * "Get the app", first thing in the footer. The store links are set in the XTM
 * admin's Plans + content > Mobile app. Until a store link exists its badge
 * still shows, dimmed and not clickable, with the "coming soon" line under it;
 * adding the link in the admin turns that badge into a real download button.
 * The heading and lines are Site copy > Footer.
 */
export default function AppBand() {
  const { t, copy, content } = useCopy();
  const { appStore, playStore } = content.config.links;
  const footer = copy?.footer || {};
  const live = Boolean(appStore || playStore);

  // A badge is a link once its store is live, and a dimmed image before that.
  const badge = (href, src, alt, w) =>
    href ? (
      <a className="store-badge" href={href} target="_blank" rel="noopener noreferrer">
        <img src={src} alt={alt} width={w} height="48" loading="lazy" decoding="async" />
      </a>
    ) : (
      <span className="store-badge is-soon" aria-disabled="true">
        <img src={src} alt={alt} width={w} height="48" loading="lazy" decoding="async" />
      </span>
    );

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
          {badge(appStore, appStoreBadge, 'Download on the App Store', '144')}
          {badge(playStore, googlePlayBadge, 'Get it on Google Play', '162')}
          {!live && footer.appSoonNote && <p className="store-soon">{t(footer.appSoonNote)}</p>}
        </div>
      </section>
    </div>
  );
}
