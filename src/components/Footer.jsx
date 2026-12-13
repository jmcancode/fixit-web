import { Link } from 'react-router-dom';
import SectionLink from './SectionLink.jsx';
import AppBand from './AppBand.jsx';
import Icon from './Icon.jsx';
import { useCopy } from '../lib/copy.js';
import { telHref } from '../lib/format.js';
import logo from '../assets/logo/logo.webp';
import '../styles/footer.css';

// xtm-construction.com's footer, with this site's pages. Copy is Site copy >
// Footer; the column of section links reuses the header's link names.
export default function Footer() {
  const { t, copy, content } = useCopy();
  const { config, plans } = content;
  const { footer, nav } = copy;
  const { phone, email } = config.support;
  // XTM's accounts; a link left blank in the admin drops its icon.
  const socials = [
    ['instagram', config.links.instagram, 'Instagram'],
    ['linkedin', config.links.linkedin, 'LinkedIn'],
    ['youtube', config.links.youtube, 'YouTube'],
  ].filter(([, href]) => href);

  return (
    <footer className="footer">
      <AppBand />
      <div className="container footer-grid">
        <div className="footer-brand">
          {/* The mark goes to XTM Construction's own site, not back up this page. */}
          <a className="footer-logo" href={config.links.xtm} target="_blank" rel="noopener">
            <img src={logo} alt={config.operatedBy} width="240" height="189" loading="lazy" />
          </a>
          <p>{t(footer.blurb)}</p>
        </div>

        <div className="footer-cols">
          <div className="footer-col">
            <h2 className="footer-heading">{t(footer.planHeading)}</h2>
            <SectionLink hash="how">{t(nav.howLink)}</SectionLink>
            <SectionLink hash="covered">{t(nav.coveredLink)}</SectionLink>
            <SectionLink hash="plans">{t(nav.plansLink)}</SectionLink>
            <SectionLink hash="faq">{t(nav.faqLink)}</SectionLink>
          </div>
          <div className="footer-col">
            <h2 className="footer-heading">{t(footer.contactHeading)}</h2>
            <a href={telHref(phone)}>{phone}</a>
            <a href={`mailto:${email}`}>{email}</a>
            <span>{t(footer.area)}</span>
          </div>
          <div className="footer-col">
            <h2 className="footer-heading">{t(footer.xtmHeading)}</h2>
            <a href={config.links.xtm} target="_blank" rel="noopener">
              {t(footer.xtmSiteLink)}
            </a>
            <a href={`${config.links.xtm}/services`} target="_blank" rel="noopener">
              {t(footer.xtmServicesLink)}
            </a>
          </div>
          {socials.length > 0 && (
            <div className="footer-col">
              <h2 className="footer-heading">{t(footer.followHeading)}</h2>
              <div className="footer-socials">
                {socials.map(([name, href, label]) => (
                  <a key={name} href={href} target="_blank" rel="noreferrer" aria-label={label}>
                    <Icon name={name} size={18} strokeWidth={1.7} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <nav className="container footer-legal" aria-label="Legal">
        <Link to="/terms">{t(footer.termsLink)}</Link>
        <Link to="/privacy">{t(footer.privacyLink)}</Link>
        <Link to="/delete-account">{t(footer.deleteLink)}</Link>
      </nav>

      {/* The plan disclaimer reads as a sentence, so it gets its own line. */}
      <p className="container footer-disclaimer">{t(plans.disclaimer)}</p>

      <div className="container footer-bar">
        <span>{t(footer.rights)}</span>
        <span>{t(footer.badge)}</span>
      </div>

      {/* Studio credit, not client copy: B-Boy Creative's project number. */}
      <div className="container footer-credit">
        <a href="https://bboycreative.com" target="_blank" rel="noreferrer">
          bboy creative № 0132
        </a>
      </div>
    </footer>
  );
}
